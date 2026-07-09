import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { boundsOf, snapMove, type SnapGuide } from '../snap';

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
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;

  // ---- responsive scale ----
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      setScale(
        Math.max(
          0.1,
          Math.min((rect.width - 48) / CANVAS_WIDTH, (rect.height - 48) / CANVAS_HEIGHT),
        ),
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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

  const clearPreview = useCallback(() => {
    stageRef.current
      ?.querySelectorAll<HTMLElement>('[data-el-id]')
      .forEach((node) => {
        node.style.transform = '';
        node.style.removeProperty('left');
        node.style.removeProperty('top');
        node.style.removeProperty('width');
        node.style.removeProperty('height');
      });
  }, []);

  // ---- mouse interactions ----
  const onStageMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (editor.viewMode !== 'edit' || editingId || diffView?.showBefore) return;
      if (e.button !== 0) return;
      const pt = toCanvas(e.clientX, e.clientY);

      const target = e.target as HTMLElement;
      const handle = target.dataset.handle;
      if (handle && selected.length === 1) {
        const el = selected[0]!;
        setDrag({
          kind: 'resize',
          handle,
          startX: pt.x,
          startY: pt.y,
          elementId: el.id,
          origin: { x: el.x, y: el.y, w: el.w, h: el.h },
          next: { x: el.x, y: el.y, w: el.w, h: el.h },
          moved: false,
        });
        e.preventDefault();
        return;
      }

      const hit = hitTest(pt.x, pt.y);
      if (hit && !isBrokenElement(hit)) {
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
          if (ids.includes(el.id)) origin.set(el.id, { x: el.x, y: el.y });
        }
        setDrag({ kind: 'move', startX: pt.x, startY: pt.y, origin, moved: false, dx: 0, dy: 0 });
        e.preventDefault();
        return;
      }

      // Empty canvas: start marquee.
      setDrag({
        kind: 'marquee',
        startX: pt.x,
        startY: pt.y,
        x: pt.x,
        y: pt.y,
        w: 0,
        h: 0,
        additive: e.shiftKey,
      });
      if (!e.shiftKey) setSelectedIds([]);
      e.preventDefault();
    },
    [editor.viewMode, editingId, diffView, toCanvas, hitTest, selected, selectedIds, elements, setSelectedIds],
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
        const ids = [...state.origin.keys()];
        const startBounds = boundsOf(
          [...state.origin.entries()].map(([id, o]) => {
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
        clearPreview();
        const ops: Op[] = [...state.origin.entries()].map(([id, o]) => ({
          type: 'update_element',
          slideId: currentSlide.id,
          elementId: id,
          patch: { x: Math.round(o.x + state.dx), y: Math.round(o.y + state.dy) },
        }));
        void applyOps(ops, 'Move');
      } else if (state.kind === 'resize' && state.moved) {
        clearPreview();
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
        );
      } else if (state.kind === 'marquee') {
        const box = state;
        if (box.w > 4 || box.h > 4) {
          const inside = elements
            .filter(
              (el) =>
                !isBrokenElement(el) &&
                el.x < box.x + box.w &&
                el.x + el.w > box.x &&
                el.y < box.y + box.h &&
                el.y + el.h > box.y,
            )
            .map((el) => el.id);
          setSelectedIds(box.additive ? [...new Set([...selectedIds, ...inside])] : inside);
        }
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [drag !== null, elements, currentSlide, scale]);

  // ---- inline text editing ----
  const editingElement = elements.find((e) => e.id === editingId);
  const onDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      if (editor.viewMode !== 'edit' || diffView?.showBefore) return;
      const pt = toCanvas(e.clientX, e.clientY);
      const hit = hitTest(pt.x, pt.y);
      if (hit && hit.type === 'text') {
        setSelectedIds([hit.id]);
        setEditingId(hit.id);
      }
    },
    [editor.viewMode, diffView, toCanvas, hitTest, setSelectedIds],
  );

  const commitText = useCallback(
    (text: string) => {
      if (!editingId || !currentSlide) return;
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
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) void editor.redo();
        else void editor.undo();
        return;
      }
      if (!currentSlide) return;
      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedIds(elements.filter((el) => !isBrokenElement(el)).map((el) => el.id));
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const ops: Op[] = selected
          .filter((el) => !isBrokenElement(el))
          .map((el) => ({
            type: 'add_element',
            slideId: currentSlide.id,
            element: { ...structuredClone(el), id: newElementId(), x: el.x + 16, y: el.y + 16 },
          })) as Op[];
        if (ops.length > 0) void applyOps(ops, 'Duplicate');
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
        void applyOps(ops, 'Delete');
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
        const ops: Op[] = selected.map((el) => ({
          type: 'update_element',
          slideId: currentSlide.id,
          elementId: el.id,
          patch: { x: el.x + dx * step, y: el.y + dy * step },
        }));
        void applyOps(ops, 'Nudge');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editor, currentSlide, selected, applyOps, setSelectedIds]);

  if (!deck || !currentSlide) {
    return (
      <div ref={containerRef} className="flex flex-1 items-center justify-center text-ui-text-dim">
        No slides — add one from the sidebar.
      </div>
    );
  }

  const selectionBounds = selected.length > 0 ? boundsOf(selected) : null;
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
      className="relative flex flex-1 items-center justify-center overflow-hidden bg-ui-bg"
    >
      <style>{SLIDE_BASE_CSS}</style>
      <div style={{ width: CANVAS_WIDTH * scale, height: CANVAS_HEIGHT * scale }}>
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
          onDoubleClick={onDoubleClick}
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
            {selected.map((el) => (
              <div
                key={el.id}
                data-testid={`selection-box-${el.id}`}
                className="absolute border border-ui-accent"
                style={{ left: el.x, top: el.y, width: el.w, height: el.h }}
              />
            ))}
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
        <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-ui bg-ui-warn px-3 py-1 text-xs font-semibold text-black">
          Previewing state before “{diffView.rangeId}” — editing disabled
        </div>
      )}
    </div>
  );
}
