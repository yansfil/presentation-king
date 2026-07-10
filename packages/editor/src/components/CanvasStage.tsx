import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  isBrokenElement,
  newElementId,
  type EditorElement,
  type EditorSlide,
  type Op,
} from '@presentation-king/schema';
import { activeThemeId, getDesignSet, resolveTextStyle } from '@presentation-king/design-sets';
import { renderSlide, SLIDE_BASE_CSS } from '@presentation-king/renderer';
import { useEditor } from '../state';
import { boundsOf, clampToCanvas, snapMove, type SnapGuide } from '../snap';
import { elementClipboard, lastCopiedKind, regenerateSlideIds, slideClipboard } from '../clipboard';
import { imageElementFromFile } from '../images';
import ContextMenu, { type MenuItem, type MenuState } from './ContextMenu';

/** Screen-px movement below which a mousedown is a click, not a drag. */
const DRAG_THRESHOLD = 4;

type DragState =
  | {
      kind: 'move';
      startX: number;
      startY: number;
      origin: Map<string, { x: number; y: number }>;
      moved: boolean;
      dx: number;
      dy: number;
    }
  | {
      kind: 'resize';
      handle: string;
      startX: number;
      startY: number;
      elementId: string;
      origin: { x: number; y: number; w: number; h: number };
      next: { x: number; y: number; w: number; h: number };
      moved: boolean;
    }
  | {
      kind: 'marquee';
      startX: number;
      startY: number;
      x: number;
      y: number;
      w: number;
      h: number;
      additive: boolean;
      /** Full-bleed element under the press: selected on click (no drag). */
      clickId?: string;
    };

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;

function handleCursor(h: string): string {
  return (
    { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize' }[
      h
    ] ?? 'default'
  );
}

export default function CanvasStage() {
  const editor = useEditor();
  const { deck, currentSlide, selectedIds, setSelectedIds, applyOps, diffView } = editor;
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [dropHint, setDropHint] = useState(false);
  /** Text elements whose content spills past their box (editor-only warning). */
  const [overflowIds, setOverflowIds] = useState<string[]>([]);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;
  /** Pending arrow-key nudge, accumulated locally and committed once idle. */
  const nudgeRef = useRef<{
    dx: number;
    dy: number;
    slideId: string;
    baseline: Map<string, { x: number; y: number }>;
    timer: ReturnType<typeof setTimeout> | null;
  } | null>(null);
  /**
   * Positions committed to the server but not yet reflected in the rendered
   * deck. The housekeeping layout effect holds these elements at their
   * target via transform until the refresh catches up — releasing the
   * preview at mouseup made every drop flash back to the origin for a full
   * round trip.
   */
  const pendingCommitRef = useRef<Map<string, { x: number; y: number }> | null>(null);

  const queueCommitTargets = useCallback((targets: Map<string, { x: number; y: number }>) => {
    const merged = new Map(pendingCommitRef.current ?? []);
    for (const [id, t] of targets) merged.set(id, t);
    pendingCommitRef.current = merged;
  }, []);

  // ---- responsive scale (fit-to-window unless the user picked a zoom) ----
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const apply = () => {
      const rect = el.getBoundingClientRect();
      const fit = Math.max(
        0.1,
        Math.min((rect.width - 48) / CANVAS_WIDTH, (rect.height - 48) / CANVAS_HEIGHT),
      );
      setScale(editor.zoom === 'fit' ? fit : editor.zoom);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, [editor.zoom]);

  // In diff "before" preview mode, show the range's before deck slide.
  const displaySlide: EditorSlide | null = useMemo(() => {
    if (diffView?.showBefore && diffView.beforeDeck) {
      return (
        diffView.beforeDeck.slides.find((s) => s.id === currentSlide?.id) ??
        diffView.beforeDeck.slides[0] ??
        null
      );
    }
    return currentSlide;
  }, [diffView, currentSlide]);

  const displayDeck = diffView?.showBefore && diffView.beforeDeck ? diffView.beforeDeck : deck;

  const slideHtml = useMemo(() => {
    if (!displayDeck || !displaySlide) return '';
    return renderSlide(displayDeck, displaySlide, { mode: 'editor', assetBase: '/assets-deck/' });
  }, [displayDeck, displaySlide]);

  const elements: EditorElement[] = useMemo(
    () => (currentSlide ? currentSlide.elements : []),
    [currentSlide],
  );
  const selected = useMemo(
    () => elements.filter((e) => selectedIds.includes(e.id)),
    [elements, selectedIds],
  );

  const toCanvas = useCallback(
    (clientX: number, clientY: number) => {
      const rect = stageRef.current!.getBoundingClientRect();
      return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
    },
    [scale],
  );

  const hitTest = useCallback(
    (x: number, y: number): EditorElement | null => {
      for (let i = elements.length - 1; i >= 0; i--) {
        const el = elements[i]!;
        if (x >= el.x && x <= el.x + el.w && y >= el.y && y <= el.y + el.h) return el;
      }
      return null;
    },
    [elements],
  );

  // ---- live drag preview (imperative transforms on rendered nodes) ----
  const previewMove = useCallback((ids: string[], dx: number, dy: number) => {
    for (const id of ids) {
      const node = stageRef.current?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`);
      if (node) node.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  }, []);

  /**
   * Drop the move/nudge preview transform. Never touches left/top/width/
   * height: the renderer positions elements with those inline styles, so
   * removing them would teleport a node to 0,0.
   */
  const clearPreview = useCallback(() => {
    stageRef.current
      ?.querySelectorAll<HTMLElement>('[data-el-id]')
      .forEach((node) => {
        node.style.transform = '';
      });
  }, []);

  /** Un-apply a resize preview by restoring the gesture's origin box. */
  const restoreResizeNode = useCallback(
    (state: { elementId: string; origin: { x: number; y: number; w: number; h: number } }) => {
      const node = stageRef.current?.querySelector<HTMLElement>(
        `[data-el-id="${CSS.escape(state.elementId)}"]`,
      );
      if (!node) return;
      node.style.left = `${state.origin.x}px`;
      node.style.top = `${state.origin.y}px`;
      node.style.width = `${state.origin.w}px`;
      node.style.height = `${state.origin.h}px`;
    },
    [],
  );

  /**
   * Commit any pending arrow-key nudge. Positions are computed from the
   * baseline captured at the first keypress, so rapid presses never build
   * ops from stale coordinates (lost-update fix).
   */
  const flushNudge = useCallback((): Promise<void> => {
    const pending = nudgeRef.current;
    if (!pending) return Promise.resolve();
    if (pending.timer) clearTimeout(pending.timer);
    nudgeRef.current = null;
    if (pending.dx !== 0 || pending.dy !== 0) {
      const ops: Op[] = [...pending.baseline.entries()].map(([id, o]) => {
        const el = elements.find((x) => x.id === id);
        return {
          type: 'update_element',
          slideId: pending.slideId,
          elementId: id,
          patch: clampToCanvas(o.x + pending.dx, o.y + pending.dy, el?.w ?? 24, el?.h ?? 24),
        };
      });
      const targets = new Map<string, { x: number; y: number }>();
      for (const op of ops) {
        if (op.type === 'update_element') {
          targets.set(op.elementId, { x: op.patch.x as number, y: op.patch.y as number });
        }
      }
      queueCommitTargets(targets);
      return applyOps(ops, 'Nudge').then((ok) => {
        if (!ok) {
          pendingCommitRef.current = null;
          clearPreview();
        }
      });
    }
    clearPreview();
    return Promise.resolve();
  }, [clearPreview, queueCommitTargets, applyOps, elements]);

  // Editor-only warning: flag text that spills past its box so a user who
  // shrank a box too far notices before presenting/exporting (R4-03).
  useLayoutEffect(() => {
    const ids: string[] = [];
    stageRef.current
      ?.querySelectorAll<HTMLElement>('[data-testid="slide-render"] .pk-text')
      .forEach((node) => {
        if (node.scrollHeight > node.clientHeight + 2 || node.scrollWidth > node.clientWidth + 2) {
          const id = node.getAttribute('data-el-id');
          if (id) ids.push(id);
        }
      });
    setOverflowIds((prev) => (prev.join('|') === ids.join('|') ? prev : ids));
  }, [slideHtml]);

  // If the element being edited was deleted externally (agent op, another
  // tab), drop the editing state so the canvas doesn't freeze (R2-01).
  useEffect(() => {
    if (editingId && !elements.some((el) => el.id === editingId)) setEditingId(null);
  }, [editingId, elements]);

  // Re-render housekeeping (runs before paint on EVERY render): any render
  // can replace the slide HTML with fresh nodes that carry no preview, so
  // every visual override is re-derived here as "target − current deck
  // coords". That makes previews survive mid-gesture refreshes and lets a
  // committed move settle to transform 0 the moment the deck catches up —
  // deterministic, no flash, no timing games.
  useLayoutEffect(() => {
    const nodeOf = (id: string) =>
      stageRef.current?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`);
    /** Hold `id` at (tx,ty); returns true once the deck itself is there. */
    const applyAbs = (id: string, tx: number, ty: number): boolean => {
      const el = elements.find((x) => x.id === id);
      const node = nodeOf(id);
      if (!el || !node) return true; // deleted → nothing left to hold
      const dx = tx - el.x;
      const dy = ty - el.y;
      node.style.transform = dx !== 0 || dy !== 0 ? `translate(${dx}px, ${dy}px)` : '';
      return dx === 0 && dy === 0;
    };

    // 1. Committed-but-unpainted moves: keep elements at their target until
    //    the refreshed deck arrives, then the transforms zero out.
    const pending = pendingCommitRef.current;
    if (pending) {
      let settled = true;
      for (const [id, t] of pending) if (!applyAbs(id, t.x, t.y)) settled = false;
      if (settled) pendingCommitRef.current = null;
    }

    // 2. Accumulated arrow-key nudge preview.
    const nudge = nudgeRef.current;
    if (nudge) {
      for (const [id, o] of nudge.baseline) applyAbs(id, o.x + nudge.dx, o.y + nudge.dy);
    }

    // 3. Active gesture preview (drag/resize) wins over everything.
    const gesture = dragRef.current;
    if (gesture?.kind === 'move' && gesture.moved) {
      for (const [id, o] of gesture.origin) applyAbs(id, o.x + gesture.dx, o.y + gesture.dy);
    } else if (gesture?.kind === 'resize' && gesture.moved) {
      const node = nodeOf(gesture.elementId);
      if (node) {
        node.style.left = `${gesture.next.x}px`;
        node.style.top = `${gesture.next.y}px`;
        node.style.width = `${gesture.next.w}px`;
        node.style.height = `${gesture.next.h}px`;
      }
    }

    // 4. Hide the element being inline-edited so the overlay editor is the
    //    only visible copy of the text (no double text).
    if (!editingId) return;
    const node = stageRef.current?.querySelector<HTMLElement>(
      `[data-testid="slide-render"] [data-el-id="${CSS.escape(editingId)}"]`,
    );
    if (node) node.style.visibility = 'hidden';
    return () => {
      if (node) node.style.visibility = '';
    };
  });

  const commitText = useCallback(
    (raw: string) => {
      if (!editingId || !currentSlide) return;
      // contentEditable leaves trailing newlines behind (e.g. after
      // clearing everything); normalize so an emptied box commits "".
      let text = raw.replace(/\r/g, '').replace(/\n+$/, '');
      if (text.trim() === '') text = '';
      const el = elements.find((x) => x.id === editingId);
      setEditingId(null);
      if (el && el.type === 'text' && text !== el.text) {
        void applyOps(
          [
            {
              type: 'update_element',
              slideId: currentSlide.id,
              elementId: editingId,
              patch: { text },
            },
          ],
          'Edit text',
        );
      }
    },
    [editingId, currentSlide, elements, applyOps],
  );

  // ---- mouse interactions ----
  const onStageMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (editor.viewMode !== 'edit' || diffView?.showBefore) return;
      if (e.button !== 0) return;
      if (editingId) {
        // Clicking inside the inline editor moves the caret — leave it be.
        if ((e.target as HTMLElement).closest('[data-testid="inline-editor"]')) return;
        // Otherwise commit the edit and continue with this mousedown so a
        // drag on another element starts in one gesture (R2-05).
        const editorNode = stageRef.current?.querySelector<HTMLElement>(
          '[data-testid="inline-editor"]',
        );
        if (editorNode) commitText(editorNode.innerText);
        else setEditingId(null);
      }
      // A pending nudge shifts where elements really are; fold it into the
      // drag origin so an immediate drag doesn't lose the nudge.
      const pendingNudge = nudgeRef.current;
      const nudgeOffset = (id: string) =>
        pendingNudge?.baseline.has(id)
          ? { dx: pendingNudge.dx, dy: pendingNudge.dy }
          : { dx: 0, dy: 0 };
      void flushNudge();
      const pt = toCanvas(e.clientX, e.clientY);

      const target = e.target as HTMLElement;
      const handle = target.dataset.handle;
      if (handle && selected.length === 1) {
        const el = selected[0]!;
        const off = nudgeOffset(el.id);
        setDrag({
          kind: 'resize',
          handle,
          startX: pt.x,
          startY: pt.y,
          elementId: el.id,
          origin: { x: el.x + off.dx, y: el.y + off.dy, w: el.w, h: el.h },
          next: { x: el.x + off.dx, y: el.y + off.dy, w: el.w, h: el.h },
          moved: false,
        });
        e.preventDefault();
        return;
      }

      const hit = hitTest(pt.x, pt.y);
      // A full-bleed background element would make marquee selection
      // impossible and get dragged by every stray press. Unless it's already
      // selected, a drag over it marquees; a plain click still selects it.
      const coversCanvas =
        hit && hit.w * hit.h >= 0.9 * CANVAS_WIDTH * CANVAS_HEIGHT && !selectedIds.includes(hit.id);
      if (hit && !isBrokenElement(hit) && !coversCanvas) {
        let ids = selectedIds;
        if (e.shiftKey) {
          ids = selectedIds.includes(hit.id)
            ? selectedIds.filter((id) => id !== hit.id)
            : [...selectedIds, hit.id];
          setSelectedIds(ids);
          return; // shift+click adjusts selection without starting a drag
        }
        if (!selectedIds.includes(hit.id)) {
          ids = [hit.id];
          setSelectedIds(ids);
        }
        const origin = new Map<string, { x: number; y: number }>();
        for (const el of elements) {
          if (ids.includes(el.id)) {
            const off = nudgeOffset(el.id);
            origin.set(el.id, { x: el.x + off.dx, y: el.y + off.dy });
          }
        }
        setDrag({ kind: 'move', startX: pt.x, startY: pt.y, origin, moved: false, dx: 0, dy: 0 });
        e.preventDefault();
        return;
      }

      // Empty canvas (or an unselected full-bleed background): start marquee.
      setDrag({
        kind: 'marquee',
        startX: pt.x,
        startY: pt.y,
        x: pt.x,
        y: pt.y,
        w: 0,
        h: 0,
        additive: e.shiftKey,
        clickId: coversCanvas && hit && !isBrokenElement(hit) ? hit.id : undefined,
      });
      if (!e.shiftKey) setSelectedIds([]);
      e.preventDefault();
    },
    [editor.viewMode, editingId, diffView, toCanvas, hitTest, selected, selectedIds, elements, setSelectedIds, commitText, flushNudge],
  );

  useEffect(() => {
    if (!drag) return;

    const onMove = (e: MouseEvent) => {
      const state = dragRef.current;
      if (!state) return;
      const pt = toCanvas(e.clientX, e.clientY);

      if (state.kind === 'move') {
        const rawDx = pt.x - state.startX;
        const rawDy = pt.y - state.startY;
        // A click with hand jitter must never nudge the element: the drag
        // only arms after the pointer travels a few *screen* pixels.
        if (!state.moved && Math.hypot(rawDx, rawDy) * scale < DRAG_THRESHOLD) return;
        // Elements can vanish mid-drag (agent op, another tab) — drag only
        // what still exists; cancel when nothing is left (R2-02).
        const live = [...state.origin.entries()].filter(([id]) =>
          elements.some((el) => el.id === id),
        );
        if (live.length === 0) {
          setDrag(null);
          setGuides([]);
          clearPreview();
          return;
        }
        const ids = live.map(([id]) => id);
        const startBounds = boundsOf(
          live.map(([id, o]) => {
            const el = elements.find((x) => x.id === id)!;
            return { x: o.x, y: o.y, w: el.w, h: el.h };
          }),
        );
        const others = elements.filter((el) => !ids.includes(el.id));
        const snapped = e.altKey
          ? { dx: rawDx, dy: rawDy, guides: [] }
          : snapMove(startBounds, rawDx, rawDy, others);
        setGuides(snapped.guides);
        previewMove(ids, snapped.dx, snapped.dy);
        setDrag({ ...state, moved: true, dx: snapped.dx, dy: snapped.dy });
      } else if (state.kind === 'resize') {
        if (!elements.some((el) => el.id === state.elementId)) {
          setDrag(null);
          setGuides([]);
          clearPreview();
          return;
        }
        const dx = pt.x - state.startX;
        const dy = pt.y - state.startY;
        const o = state.origin;
        let { x, y, w, h } = o;
        if (state.handle.includes('e')) w = Math.max(8, o.w + dx);
        if (state.handle.includes('s')) h = Math.max(8, o.h + dy);
        if (state.handle.includes('w')) {
          w = Math.max(8, o.w - dx);
          x = o.x + (o.w - w);
        }
        if (state.handle.includes('n')) {
          h = Math.max(8, o.h - dy);
          y = o.y + (o.h - h);
        }
        const node = stageRef.current?.querySelector<HTMLElement>(
          `[data-el-id="${CSS.escape(state.elementId)}"]`,
        );
        if (node) {
          node.style.left = `${x}px`;
          node.style.top = `${y}px`;
          node.style.width = `${w}px`;
          node.style.height = `${h}px`;
        }
        setDrag({ ...state, next: { x, y, w, h }, moved: true });
      } else {
        const x = Math.min(state.startX, pt.x);
        const y = Math.min(state.startY, pt.y);
        setDrag({
          ...state,
          x,
          y,
          w: Math.abs(pt.x - state.startX),
          h: Math.abs(pt.y - state.startY),
        });
      }
    };

    const onUp = () => {
      const state = dragRef.current;
      setDrag(null);
      setGuides([]);
      if (!state || !currentSlide) return;

      if (state.kind === 'move' && state.moved) {
        const ops: Op[] = [...state.origin.entries()]
          .filter(([id]) => elements.some((el) => el.id === id))
          .map(([id, o]) => {
            const el = elements.find((x) => x.id === id)!;
            return {
              type: 'update_element',
              slideId: currentSlide.id,
              elementId: id,
              patch: clampToCanvas(o.x + state.dx, o.y + state.dy, el.w, el.h),
            };
          });
        // Hold elements at the committed target until the refreshed HTML
        // paints — clearing now would flash them back to the origin.
        if (ops.length > 0) {
          const targets = new Map<string, { x: number; y: number }>();
          for (const op of ops) {
            if (op.type === 'update_element') {
              targets.set(op.elementId, { x: op.patch.x as number, y: op.patch.y as number });
            }
          }
          queueCommitTargets(targets);
          void applyOps(ops, 'Move').then((ok) => {
            if (!ok) {
              pendingCommitRef.current = null;
              clearPreview();
            }
          });
        } else {
          clearPreview();
        }
      } else if (state.kind === 'resize' && state.moved) {
        if (!elements.some((el) => el.id === state.elementId)) {
          clearPreview();
          return;
        }
        void applyOps(
          [
            {
              type: 'update_element',
              slideId: currentSlide.id,
              elementId: state.elementId,
              patch: {
                x: Math.round(state.next.x),
                y: Math.round(state.next.y),
                w: Math.round(state.next.w),
                h: Math.round(state.next.h),
              },
            },
          ],
          'Resize',
        ).then((ok) => {
          // On success the preview box already equals the committed box; the
          // refreshed HTML replaces it seamlessly. Only a failure rolls back.
          if (!ok) restoreResizeNode(state);
        });
      } else if (state.kind === 'marquee') {
        const box = state;
        if (box.w > 4 || box.h > 4) {
          // Containment, not intersection (Slides/PowerPoint convention) —
          // otherwise a full-bleed background joins every marquee selection.
          const inside = elements
            .filter(
              (el) =>
                !isBrokenElement(el) &&
                el.x >= box.x &&
                el.y >= box.y &&
                el.x + el.w <= box.x + box.w &&
                el.y + el.h <= box.y + box.h,
            )
            .map((el) => el.id);
          setSelectedIds(box.additive ? [...new Set([...selectedIds, ...inside])] : inside);
        } else if (box.clickId && elements.some((el) => el.id === box.clickId)) {
          // Plain click on a full-bleed background: select it (drag it on
          // the next gesture, once selected).
          setSelectedIds([box.clickId]);
        }
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Cancel the in-progress gesture without committing (R2-04).
        const state = dragRef.current;
        setDrag(null);
        setGuides([]);
        if (state?.kind === 'resize') restoreResizeNode(state);
        clearPreview();
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKey);
    };
  }, [drag !== null, elements, currentSlide, scale]);

  // ---- inline text editing ----
  const editingElement = elements.find((e) => e.id === editingId);
  const focusEmbedEditor = useCallback((id: string) => {
    setSelectedIds([id]);
    // Inspector's HTML section mounts on the next render.
    setTimeout(() => {
      document
        .querySelector<HTMLTextAreaElement>('[data-testid="embed-html-input"]')
        ?.focus();
    }, 50);
  }, [setSelectedIds]);

  const onDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      if (editor.viewMode !== 'edit' || diffView?.showBefore) return;
      const pt = toCanvas(e.clientX, e.clientY);
      const hit = hitTest(pt.x, pt.y);
      if (hit && hit.type === 'text') {
        setSelectedIds([hit.id]);
        setEditingId(hit.id);
      } else if (hit && hit.type === 'html-embed') {
        focusEmbedEditor(hit.id);
      }
    },
    [editor.viewMode, diffView, toCanvas, hitTest, setSelectedIds, focusEmbedEditor],
  );

  // ---- cursor feedback (imperative — mousemove must not re-render) ----
  const onStageHover = useCallback(
    (e: React.MouseEvent) => {
      const node = stageRef.current;
      if (!node) return;
      if (dragRef.current) {
        node.style.cursor = dragRef.current.kind === 'move' ? 'grabbing' : '';
        return;
      }
      if (editor.viewMode !== 'edit' || diffView?.showBefore || editingId) {
        node.style.cursor = '';
        return;
      }
      if ((e.target as HTMLElement).dataset.handle) return; // handles set their own
      const pt = toCanvas(e.clientX, e.clientY);
      node.style.cursor = hitTest(pt.x, pt.y) ? 'move' : 'default';
    },
    [editor.viewMode, diffView, editingId, toCanvas, hitTest],
  );

  // ---- clipboard (in-app + OS marker so paste works across tabs) ----
  const copySelected = useCallback(() => {
    const targets = selected.filter((el) => !isBrokenElement(el));
    if (targets.length === 0) return false;
    elementClipboard.set(targets as never);
    navigator.clipboard
      ?.writeText(`pk-elements:${JSON.stringify(targets)}`)
      .catch(() => undefined);
    editor.toast(`${targets.length}개 요소를 복사했어요`);
    return true;
  }, [selected, editor]);

  const pasteElements = useCallback(
    (els: EditorElement[]) => {
      if (!currentSlide || els.length === 0) return;
      const ops: Op[] = els.map((element) => ({
        type: 'add_element',
        slideId: currentSlide.id,
        element: element as never,
      }));
      void applyOps(ops, 'Paste').then(
        (ok) => ok && setSelectedIds(els.map((el) => el.id)),
      );
    },
    [currentSlide, applyOps, setSelectedIds],
  );

  /** Copy whole slides (used when no element is selected — slide scope). */
  const copySlides = useCallback(() => {
    if (!deck) return false;
    const ids =
      editor.selectedSlideIds.length > 0
        ? editor.selectedSlideIds
        : currentSlide
          ? [currentSlide.id]
          : [];
    const targets = deck.slides.filter((s) => ids.includes(s.id));
    if (targets.length === 0) return false;
    slideClipboard.set(targets);
    navigator.clipboard
      ?.writeText(`pk-slides:${JSON.stringify(targets)}`)
      .catch(() => undefined);
    editor.toast(`슬라이드 ${targets.length}장을 복사했어요`);
    return true;
  }, [deck, currentSlide, editor]);

  /** Insert already-id-regenerated slides right after the current slide. */
  const pasteSlides = useCallback(
    (slides: EditorSlide[]) => {
      if (!deck || slides.length === 0) return;
      const idx = deck.slides.findIndex((s) => s.id === currentSlide?.id);
      const at = idx >= 0 ? idx + 1 : deck.slides.length;
      const ops: Op[] = slides.map((slide, i) => ({
        type: 'add_slide',
        slide: slide as never,
        index: at + i,
      }));
      void applyOps(ops, slides.length > 1 ? 'Paste slides' : 'Paste slide').then((ok) => {
        if (ok) {
          editor.setCurrentSlideId(slides[0]!.id);
          if (slides.length > 1) editor.setSelectedSlideIds(slides.map((s) => s.id));
        }
      });
    },
    [deck, currentSlide, applyOps, editor],
  );

  const insertImageFile = useCallback(
    (file: File, cx?: number, cy?: number) => {
      if (!currentSlide) return;
      const slideId = currentSlide.id;
      editor.toast('이미지 업로드 중…');
      imageElementFromFile(file, cx, cy)
        .then((element) =>
          applyOps([{ type: 'add_element', slideId, element: element as never }], 'Add image').then(
            (ok) => ok && setSelectedIds([element.id]),
          ),
        )
        .catch((err: Error) => editor.toast(`이미지를 추가하지 못했어요 — ${err.message}`, 'error'));
    },
    [currentSlide, applyOps, setSelectedIds, editor],
  );

  // OS paste: image files, in-app element JSON, or plain text.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (editor.viewMode !== 'edit' || diffView?.showBefore || !currentSlide) return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
      if (file) {
        e.preventDefault();
        insertImageFile(file);
        return;
      }
      const text = e.clipboardData?.getData('text/plain') ?? '';
      if (text.startsWith('pk-elements:')) {
        e.preventDefault();
        try {
          const parsed = JSON.parse(text.slice('pk-elements:'.length)) as EditorElement[];
          pasteElements(
            parsed.map((el) => ({ ...el, id: newElementId(), x: el.x + 16, y: el.y + 16 })),
          );
        } catch {
          // fall through to the in-app buffer below
          if (!elementClipboard.isEmpty()) pasteElements(elementClipboard.take() as never);
        }
        return;
      }
      if (text.startsWith('pk-slides:')) {
        e.preventDefault();
        try {
          const parsed = JSON.parse(text.slice('pk-slides:'.length)) as EditorSlide[];
          pasteSlides(parsed.map(regenerateSlideIds));
        } catch {
          if (!slideClipboard.isEmpty()) pasteSlides(slideClipboard.take());
        }
        return;
      }
      // No marker in the OS clipboard: fall back to whichever scope was
      // copied last in-app (elements vs slides).
      const kind = lastCopiedKind();
      if (kind === 'elements' && !elementClipboard.isEmpty()) {
        e.preventDefault();
        pasteElements(elementClipboard.take() as never);
        return;
      }
      if (kind === 'slides' && !slideClipboard.isEmpty()) {
        e.preventDefault();
        pasteSlides(slideClipboard.take());
        return;
      }
      if (text.trim()) {
        e.preventDefault();
        pasteElements([
          {
            id: newElementId(),
            type: 'text',
            x: 440,
            y: 330,
            w: 400,
            h: 60,
            text: text.trim(),
            style: { token: 'body' },
          } as never,
        ]);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [editor.viewMode, diffView, currentSlide, insertImageFile, pasteElements, pasteSlides]);

  // ---- context menu ----
  const onContextMenu = useCallback(
    (e: React.MouseEvent) => {
      if (editor.viewMode !== 'edit' || diffView?.showBefore) return;
      e.preventDefault();
      if (editingId) return;
      const pt = toCanvas(e.clientX, e.clientY);
      const hit = hitTest(pt.x, pt.y);
      if (hit && !isBrokenElement(hit)) {
        const ids = selectedIds.includes(hit.id) ? selectedIds : [hit.id];
        if (!selectedIds.includes(hit.id)) setSelectedIds([hit.id]);
        const targets = elements.filter((el) => ids.includes(el.id) && !isBrokenElement(el));
        const one = targets.length === 1 ? targets[0] : null;
        const items: MenuItem[] = [];
        if (one?.type === 'text') {
          items.push({
            label: '텍스트 편집',
            shortcut: '더블클릭',
            onClick: () => {
              setSelectedIds([one.id]);
              setEditingId(one.id);
            },
          });
        }
        if (one?.type === 'html-embed') {
          items.push({ label: 'HTML 편집…', onClick: () => focusEmbedEditor(one.id) });
        }
        items.push(
          { label: '복사', shortcut: '⌘C', onClick: () => void copySelected() },
          {
            label: '잘라내기',
            shortcut: '⌘X',
            onClick: () => {
              if (!copySelected() || !currentSlide) return;
              const ops: Op[] = targets.map((el) => ({
                type: 'remove_element',
                slideId: currentSlide.id,
                elementId: el.id,
              }));
              setSelectedIds([]);
              void applyOps(ops, 'Cut');
            },
          },
          {
            label: '복제',
            shortcut: '⌘D',
            onClick: () => {
              if (!currentSlide) return;
              const copies = targets.map((el) => ({
                ...structuredClone(el),
                id: newElementId(),
                x: el.x + 16,
                y: el.y + 16,
              }));
              void applyOps(
                copies.map((element) => ({
                  type: 'add_element',
                  slideId: currentSlide.id,
                  element: element as never,
                })),
                'Duplicate',
              ).then((ok) => ok && setSelectedIds(copies.map((c) => c.id)));
            },
          },
          { separator: true, label: '' },
          {
            label: '맨 앞으로',
            disabled: !one,
            onClick: () => {
              if (!one || !currentSlide) return;
              void applyOps(
                [{ type: 'reorder_element', slideId: currentSlide.id, elementId: one.id, index: currentSlide.elements.length - 1 }],
                'Bring to front',
              );
            },
          },
          {
            label: '맨 뒤로',
            disabled: !one,
            onClick: () => {
              if (!one || !currentSlide) return;
              void applyOps(
                [{ type: 'reorder_element', slideId: currentSlide.id, elementId: one.id, index: 0 }],
                'Send to back',
              );
            },
          },
          { separator: true, label: '' },
          {
            label: targets.length > 1 ? `삭제 (${targets.length})` : '삭제',
            shortcut: '⌫',
            danger: true,
            onClick: () => {
              if (!currentSlide) return;
              const ops: Op[] = targets.map((el) => ({
                type: 'remove_element',
                slideId: currentSlide.id,
                elementId: el.id,
              }));
              setSelectedIds([]);
              void applyOps(ops, 'Delete');
            },
          },
        );
        setMenu({ x: e.clientX, y: e.clientY, items });
      } else {
        setMenu({
          x: e.clientX,
          y: e.clientY,
          items: [
            {
              label: '붙여넣기',
              shortcut: '⌘V',
              disabled: elementClipboard.isEmpty(),
              onClick: () => {
                const els = elementClipboard.take();
                pasteElements(
                  els.map((el) => ({
                    ...el,
                    x: Math.round(pt.x),
                    y: Math.round(pt.y),
                  })) as never,
                );
              },
            },
            {
              label: '전체 선택',
              shortcut: '⌘A',
              disabled: elements.length === 0,
              onClick: () =>
                setSelectedIds(elements.filter((el) => !isBrokenElement(el)).map((el) => el.id)),
            },
            { separator: true, label: '' },
            {
              label: '여기에 텍스트 추가',
              onClick: () =>
                pasteElements([
                  {
                    id: newElementId(),
                    type: 'text',
                    x: Math.round(pt.x),
                    y: Math.round(pt.y),
                    w: 400,
                    h: 60,
                    text: 'New text',
                    style: { token: 'body' },
                  } as never,
                ]),
            },
          ],
        });
      }
    },
    [editor.viewMode, diffView, editingId, toCanvas, hitTest, selectedIds, elements, currentSlide, setSelectedIds, applyOps, copySelected, pasteElements, focusEmbedEditor],
  );

  // ---- drag & drop image files onto the canvas ----
  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDropHint(false);
      if (editor.viewMode !== 'edit' || diffView?.showBefore || !currentSlide) return;
      const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
      if (!file) return;
      const rect = stageRef.current?.getBoundingClientRect();
      const inStage =
        rect &&
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      const pt = inStage ? toCanvas(e.clientX, e.clientY) : { x: 640, y: 360 };
      insertImageFile(file, pt.x, pt.y);
    },
    [editor.viewMode, diffView, currentSlide, toCanvas, insertImageFile],
  );


  // ---- keyboard ----
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (editor.viewMode !== 'edit') return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      // Use the physical key (e.code): with a Korean/other IME active,
      // e.key can be a Hangul jamo ('ㅋ') even for Cmd shortcuts.
      const isKey = (letter: string, code: string) =>
        e.code === code || e.key.toLowerCase() === letter;
      // Escape deselects — on a slide fully covered by a background element
      // there is no empty spot to click, so this is the only way out. The
      // drag effect owns Escape while a gesture is in progress.
      if (e.key === 'Escape' && !dragRef.current && selectedIds.length > 0) {
        setSelectedIds([]);
        return;
      }
      if (mod && isKey('z', 'KeyZ')) {
        e.preventDefault();
        // Commit any pending nudge first so undo order stays sane.
        void flushNudge().then(() => (e.shiftKey ? editor.redo() : editor.undo()));
        return;
      }
      if (!currentSlide) return;
      if (mod && isKey('a', 'KeyA')) {
        e.preventDefault();
        setSelectedIds(elements.filter((el) => !isBrokenElement(el)).map((el) => el.id));
        return;
      }
      if (mod && isKey('d', 'KeyD')) {
        e.preventDefault();
        const copies = selected
          .filter((el) => !isBrokenElement(el))
          .map((el) => ({ ...structuredClone(el), id: newElementId(), x: el.x + 16, y: el.y + 16 }));
        const ops: Op[] = copies.map((element) => ({
          type: 'add_element',
          slideId: currentSlide.id,
          element,
        })) as Op[];
        if (ops.length > 0) {
          void flushNudge()
            .then(() => applyOps(ops, 'Duplicate'))
            // Select the new copies so the next drag/Delete hits them.
            .then((ok) => ok && setSelectedIds(copies.map((c) => c.id)));
        }
        return;
      }
      // Copy scope follows the selection: elements when elements are
      // selected, otherwise the selected slide(s).
      if (mod && isKey('c', 'KeyC')) {
        if (selected.length > 0) {
          e.preventDefault();
          copySelected();
        } else if (copySlides()) {
          e.preventDefault();
        }
        return;
      }
      if (mod && isKey('x', 'KeyX')) {
        if (selected.length > 0) {
          e.preventDefault();
          if (copySelected()) {
            const ops: Op[] = selected.map((el) => ({
              type: 'remove_element',
              slideId: currentSlide.id,
              elementId: el.id,
            }));
            setSelectedIds([]);
            void flushNudge().then(() => applyOps(ops, 'Cut'));
          }
        } else if (deck && copySlides()) {
          e.preventDefault();
          const ids =
            editor.selectedSlideIds.length > 0 ? editor.selectedSlideIds : [currentSlide.id];
          void applyOps(
            ids.map((slideId) => ({ type: 'remove_slide', slideId })),
            ids.length > 1 ? 'Cut slides' : 'Cut slide',
          );
        }
        return;
      }
      // Slide navigation: PageUp/PageDown always; ↑/↓ when nothing selected.
      const slideStep =
        e.key === 'PageDown' ? 1
        : e.key === 'PageUp' ? -1
        : selected.length === 0 && e.key === 'ArrowDown' ? 1
        : selected.length === 0 && e.key === 'ArrowUp' ? -1
        : 0;
      if (slideStep !== 0 && deck) {
        e.preventDefault();
        const idx = deck.slides.findIndex((s) => s.id === currentSlide.id);
        const next = deck.slides[idx + slideStep];
        if (next) editor.setCurrentSlideId(next.id);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected.length > 0) {
        e.preventDefault();
        const ops: Op[] = selected.map((el) => ({
          type: 'remove_element',
          slideId: currentSlide.id,
          elementId: el.id,
        }));
        setSelectedIds([]);
        void flushNudge().then(() => applyOps(ops, 'Delete'));
        return;
      }
      const arrow: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (arrow[e.key] && selected.length > 0) {
        e.preventDefault();
        const [dx, dy] = arrow[e.key]!;
        const step = e.shiftKey ? 10 : 1;
        // Accumulate locally with an immediate visual preview; commit once
        // idle. Rapid presses therefore never race the server round trip.
        let pending = nudgeRef.current;
        if (!pending) {
          const baseline = new Map<string, { x: number; y: number }>();
          for (const el of selected) baseline.set(el.id, { x: el.x, y: el.y });
          pending = { dx: 0, dy: 0, slideId: currentSlide.id, baseline, timer: null };
          nudgeRef.current = pending;
        }
        if (pending.timer) clearTimeout(pending.timer);
        pending.dx += dx * step;
        pending.dy += dy * step;
        previewMove([...pending.baseline.keys()], pending.dx, pending.dy);
        pending.timer = setTimeout(() => void flushNudge(), 250);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editor, deck, currentSlide, selected, elements, applyOps, setSelectedIds, flushNudge, previewMove, copySelected, copySlides]);

  if (!deck || !currentSlide) {
    return (
      <div ref={containerRef} className="flex flex-1 items-center justify-center text-ui-text-dim">
        No slides — add one from the sidebar.
      </div>
    );
  }

  /**
   * Where an element is VISUALLY right now — gesture/nudge/uncommitted
   * previews included. Overlays (selection border, handles, badges) must be
   * drawn here, not at the deck coords, or they detach from the content
   * during a drag.
   */
  const visualBox = (el: EditorElement): { x: number; y: number; w: number; h: number } => {
    if (drag?.kind === 'move' && drag.moved && drag.origin.has(el.id)) {
      const o = drag.origin.get(el.id)!;
      return { x: o.x + drag.dx, y: o.y + drag.dy, w: el.w, h: el.h };
    }
    if (drag?.kind === 'resize' && drag.moved && drag.elementId === el.id) return drag.next;
    const nudge = nudgeRef.current;
    if (nudge?.baseline.has(el.id)) {
      const o = nudge.baseline.get(el.id)!;
      return { x: o.x + nudge.dx, y: o.y + nudge.dy, w: el.w, h: el.h };
    }
    const pending = pendingCommitRef.current?.get(el.id);
    if (pending) return { x: pending.x, y: pending.y, w: el.w, h: el.h };
    return el;
  };

  const selectionBounds = selected.length > 0 ? boundsOf(selected.map(visualBox)) : null;
  const diffHighlights =
    diffView && !diffView.showBefore
      ? elements.filter((el) => diffView.changedElementIds.includes(el.id))
      : [];

  const editingStyle = (() => {
    if (!editingElement || editingElement.type !== 'text' || !deck) return undefined;
    const set = getDesignSet(activeThemeId(deck.meta));
    if (!set) return undefined;
    const rs = resolveTextStyle(set, editingElement.style);
    return {
      fontFamily: rs.fontFamily,
      fontSize: rs.fontSize,
      fontWeight: rs.fontWeight,
      lineHeight: rs.lineHeight,
      color: rs.color,
      textAlign: rs.align,
      fontStyle: rs.italic ? 'italic' : undefined,
    } as React.CSSProperties;
  })();

  return (
    <div
      ref={containerRef}
      data-testid="canvas-container"
      className="relative flex flex-1 overflow-auto bg-ui-bg"
      onDragOver={(e) => {
        if ([...e.dataTransfer.items].some((i) => i.type.startsWith('image/'))) {
          e.preventDefault();
          setDropHint(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.target === e.currentTarget) setDropHint(false);
      }}
      onDrop={onDrop}
    >
      <style>{SLIDE_BASE_CSS}</style>
      <div className="m-auto p-6" style={{ width: CANVAS_WIDTH * scale + 48, height: CANVAS_HEIGHT * scale + 48 }}>
        <div
          ref={stageRef}
          data-testid="canvas-stage"
          className="relative shadow-ui-pop"
          style={{
            width: CANVAS_WIDTH,
            height: CANVAS_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          onMouseDown={onStageMouseDown}
          onMouseMove={onStageHover}
          onDoubleClick={onDoubleClick}
          onContextMenu={onContextMenu}
        >
          {/* Rendered slide (shared renderer) — hit-testing is manual. */}
          <div
            data-testid="slide-render"
            style={{ pointerEvents: 'none' }}
            dangerouslySetInnerHTML={{ __html: slideHtml }}
          />

          {/* Overlay: selection, handles, guides, marquee, diff highlights */}
          <div className="absolute inset-0" data-testid="canvas-overlay">
            {diffHighlights.map((el) => (
              <div
                key={`diff-${el.id}`}
                data-testid={`diff-highlight-${el.id}`}
                className="absolute border-2 border-ui-warn"
                style={{ left: el.x - 3, top: el.y - 3, width: el.w + 6, height: el.h + 6 }}
              />
            ))}
            {!diffView?.showBefore &&
              overflowIds.map((id) => {
                const el = elements.find((x) => x.id === id);
                if (!el) return null;
                const b = visualBox(el);
                return (
                  <div
                    key={`ovf-${id}`}
                    data-testid={`overflow-badge-${id}`}
                    title="텍스트가 상자를 넘칩니다 — 상자를 키우거나 글자 크기를 줄이세요"
                    className="pointer-events-none absolute"
                    style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
                  >
                    <div className="absolute inset-0 border border-dashed border-ui-warn/80" />
                    <div className="absolute -top-0.5 left-0 -translate-y-full rounded bg-ui-warn px-1 text-[10px] font-semibold text-black">
                      overflow
                    </div>
                  </div>
                );
              })}
            {selected.map((el) => {
              const b = visualBox(el);
              return (
                <div
                  key={el.id}
                  data-testid={`selection-box-${el.id}`}
                  className="absolute border border-ui-accent"
                  style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
                />
              );
            })}
            {selectionBounds && selected.length === 1 && !editingId && (
              <>
                {HANDLES.map((h) => {
                  const b = selectionBounds;
                  const cx = h.includes('w') ? b.x : h.includes('e') ? b.x + b.w : b.x + b.w / 2;
                  const cy = h.includes('n') ? b.y : h.includes('s') ? b.y + b.h : b.y + b.h / 2;
                  return (
                    <div
                      key={h}
                      data-handle={h}
                      data-testid={`resize-handle-${h}`}
                      className="absolute border border-ui-accent bg-white"
                      style={{
                        left: cx - 5,
                        top: cy - 5,
                        width: 10,
                        height: 10,
                        cursor: handleCursor(h),
                      }}
                    />
                  );
                })}
              </>
            )}
            {guides.map((g, i) => (
              <div
                key={i}
                className="absolute bg-ui-accent"
                data-testid="snap-guide"
                style={
                  g.orientation === 'v'
                    ? { left: g.pos, top: 0, width: 1, height: CANVAS_HEIGHT }
                    : { top: g.pos, left: 0, height: 1, width: CANVAS_WIDTH }
                }
              />
            ))}
            {drag?.kind === 'marquee' && (
              <div
                className="absolute border border-ui-accent bg-ui-accent/10"
                data-testid="marquee"
                style={{ left: drag.x, top: drag.y, width: drag.w, height: drag.h }}
              />
            )}
            {editingElement && editingElement.type === 'text' && (
              <div
                data-testid="inline-editor"
                contentEditable
                suppressContentEditableWarning
                autoFocus
                className="absolute outline-2 outline-ui-accent"
                style={{
                  left: editingElement.x,
                  top: editingElement.y,
                  width: editingElement.w,
                  minHeight: editingElement.h,
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'break-word',
                  background: 'transparent',
                  ...editingStyle,
                }}
                ref={(node) => {
                  if (node && node.innerText !== editingElement.text && !node.dataset.init) {
                    node.innerText = editingElement.text;
                    node.dataset.init = '1';
                    node.focus();
                    const range = document.createRange();
                    range.selectNodeContents(node);
                    const sel = window.getSelection();
                    sel?.removeAllRanges();
                    sel?.addRange(range);
                  }
                }}
                onBlur={(e) => commitText((e.target as HTMLElement).innerText)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    commitText((e.target as HTMLElement).innerText);
                  }
                  e.stopPropagation();
                }}
              />
            )}
          </div>
        </div>
      </div>
      {diffView?.showBefore && (
        <div className="absolute top-3 left-1/2 z-40 -translate-x-1/2 rounded-ui bg-ui-warn px-3 py-1 text-xs font-semibold text-black">
          Previewing state before “{diffView.rangeId}” — editing disabled
        </div>
      )}
      {dropHint && (
        <div className="pointer-events-none absolute inset-2 z-40 flex items-center justify-center rounded-ui border-2 border-dashed border-ui-accent bg-ui-accent/5 text-sm text-ui-accent">
          이미지를 놓으면 슬라이드에 추가돼요
        </div>
      )}
      {menu && <ContextMenu menu={menu} onClose={() => setMenu(null)} />}
    </div>
  );
}
