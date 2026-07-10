import { useEffect, useMemo, useRef, useState } from 'react';
import { newSlideId, type EditorSlide, type Op } from '@presentation-king/schema';
import { renderSlide } from '@presentation-king/renderer';
import { useEditor } from '../state';
import { slideClipboard } from '../clipboard';
import ContextMenu, { type MenuState } from './ContextMenu';

const THUMB_SCALE = 0.115;
/** Screen px a press must travel before it becomes a reorder drag. */
const DRAG_THRESHOLD = 5;

function Thumb({ slide }: { slide: EditorSlide }) {
  const { deck } = useEditor();
  const html = useMemo(
    () => (deck ? renderSlide(deck, slide, { mode: 'editor', assetBase: '/assets-deck/' }) : ''),
    [deck, slide],
  );
  return (
    <div
      className="pointer-events-none origin-top-left"
      style={{ transform: `scale(${THUMB_SCALE})`, width: 1280, height: 720 }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function cloneSlide(slide: EditorSlide): EditorSlide {
  const copy = structuredClone(slide) as EditorSlide;
  copy.id = newSlideId();
  copy.elements = copy.elements.map((el) => ({
    ...el,
    id: `${el.id.split('-')[0]}-${Math.random().toString(36).slice(2, 10)}`,
  }));
  return copy;
}

export default function SlideSidebar() {
  const editor = useEditor();
  const { deck, currentSlideId, setCurrentSlideId, applyOps, selectedSlideIds, setSelectedSlideIds } =
    editor;
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  /** Pressed-but-not-yet-dragging state; promoted to a drag past the threshold. */
  const pressRef = useRef<{ index: number; x: number; y: number } | null>(null);
  /** Set while a reorder actually happened, so the click after mouseup is ignored. */
  const didDragRef = useRef(false);

  const slides = deck?.slides ?? [];

  // The reorder gesture lives on window: releasing the mouse anywhere ends
  // it — a press must never leave a sticky drag behind.
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const press = pressRef.current;
      if (!press) return;
      if (
        dragIndex === null &&
        Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_THRESHOLD
      ) {
        setDragIndex(press.index);
        didDragRef.current = true;
      }
    };
    const onUp = () => {
      if (pressRef.current === null && dragIndex === null) return;
      if (dragIndex !== null && overIndex !== null && overIndex !== dragIndex) {
        const slide = slides[dragIndex];
        if (slide) {
          void applyOps([{ type: 'move_slide', slideId: slide.id, index: overIndex }], 'Reorder slides');
        }
      }
      pressRef.current = null;
      setDragIndex(null);
      setOverIndex(null);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragIndex, overIndex, slides, applyOps]);

  if (!deck) return null;

  const addSlide = (index: number) => {
    const slide: EditorSlide = { id: newSlideId(), elements: [] };
    void applyOps([{ type: 'add_slide', slide: slide as never, index }], 'Add slide').then(
      (ok) => ok && setCurrentSlideId(slide.id),
    );
  };

  /** Slides a context/multi action targets: the multi-selection when the
   * clicked slide is part of it, otherwise just the clicked slide. */
  const targetsOf = (slide: EditorSlide): EditorSlide[] =>
    selectedSlideIds.length > 1 && selectedSlideIds.includes(slide.id)
      ? slides.filter((s) => selectedSlideIds.includes(s.id))
      : [slide];

  const duplicateSlides = (targets: EditorSlide[], afterIndex: number) => {
    const copies = targets.map(cloneSlide);
    const ops: Op[] = copies.map((slide, i) => ({
      type: 'add_slide',
      slide: slide as never,
      index: afterIndex + 1 + i,
    }));
    void applyOps(ops, targets.length > 1 ? 'Duplicate slides' : 'Duplicate slide').then((ok) => {
      if (ok) setSelectedSlideIds(copies.map((c) => c.id));
    });
  };

  const removeSlides = (targets: EditorSlide[]) => {
    void applyOps(
      targets.map((s) => ({ type: 'remove_slide', slideId: s.id })),
      targets.length > 1 ? 'Delete slides' : 'Delete slide',
    ).then((ok) => {
      if (ok) {
        setSelectedSlideIds([]);
        editor.toast(
          targets.length > 1
            ? `슬라이드 ${targets.length}장을 삭제했어요 — Undo(↺)로 되돌릴 수 있어요`
            : '슬라이드를 삭제했어요 — Undo(↺)로 되돌릴 수 있어요',
        );
      }
    });
  };

  const onSlideClick = (slide: EditorSlide, i: number, e: React.MouseEvent) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (e.shiftKey) {
      // Range select from the current slide (anchor) — PPT convention.
      const anchor = slides.findIndex((s) => s.id === currentSlideId);
      const [from, to] = anchor <= i ? [anchor, i] : [i, anchor];
      setSelectedSlideIds(slides.slice(Math.max(0, from), to + 1).map((s) => s.id));
    } else if (e.metaKey || e.ctrlKey) {
      const base = selectedSlideIds.length > 0 ? selectedSlideIds : currentSlideId ? [currentSlideId] : [];
      setSelectedSlideIds(
        base.includes(slide.id) ? base.filter((id) => id !== slide.id) : [...base, slide.id],
      );
    } else {
      setCurrentSlideId(slide.id);
    }
  };

  const copySlides = (targets: EditorSlide[]) => {
    slideClipboard.set(targets);
    navigator.clipboard
      ?.writeText(`pk-slides:${JSON.stringify(targets)}`)
      .catch(() => undefined);
    editor.toast(`슬라이드 ${targets.length}장을 복사했어요`);
  };

  const pasteSlides = (afterIndex: number) => {
    const copies = slideClipboard.take();
    if (copies.length === 0) return;
    const ops: Op[] = copies.map((slide, i) => ({
      type: 'add_slide',
      slide: slide as never,
      index: afterIndex + 1 + i,
    }));
    void applyOps(ops, copies.length > 1 ? 'Paste slides' : 'Paste slide').then((ok) => {
      if (ok) {
        setCurrentSlideId(copies[0]!.id);
        if (copies.length > 1) setSelectedSlideIds(copies.map((c) => c.id));
      }
    });
  };

  const openMenu = (slide: EditorSlide, i: number, e: React.MouseEvent) => {
    e.preventDefault();
    const targets = targetsOf(slide);
    const n = targets.length;
    setMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { label: '아래에 새 슬라이드', onClick: () => addSlide(i + 1) },
        { label: n > 1 ? `복제 (${n}장)` : '복제', onClick: () => duplicateSlides(targets, i) },
        { separator: true, label: '' },
        {
          label: n > 1 ? `복사 (${n}장)` : '복사',
          shortcut: '⌘C',
          onClick: () => copySlides(targets),
        },
        {
          label: n > 1 ? `잘라내기 (${n}장)` : '잘라내기',
          shortcut: '⌘X',
          onClick: () => {
            copySlides(targets);
            void applyOps(
              targets.map((s) => ({ type: 'remove_slide', slideId: s.id })),
              n > 1 ? 'Cut slides' : 'Cut slide',
            ).then((ok) => ok && setSelectedSlideIds([]));
          },
        },
        {
          label: '붙여넣기',
          shortcut: '⌘V',
          disabled: slideClipboard.isEmpty(),
          onClick: () => pasteSlides(i),
        },
        { separator: true, label: '' },
        {
          label: '맨 위로 이동',
          disabled: i === 0 || n > 1,
          onClick: () => void applyOps([{ type: 'move_slide', slideId: slide.id, index: 0 }], 'Reorder slides'),
        },
        {
          label: '맨 아래로 이동',
          disabled: i === slides.length - 1 || n > 1,
          onClick: () =>
            void applyOps([{ type: 'move_slide', slideId: slide.id, index: slides.length - 1 }], 'Reorder slides'),
        },
        { separator: true, label: '' },
        { label: n > 1 ? `삭제 (${n}장)` : '삭제', danger: true, onClick: () => removeSlides(targets) },
      ],
    });
  };

  const multiSelected = selectedSlideIds.length > 1;

  return (
    <div
      data-testid="slide-sidebar"
      className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-ui-border bg-ui-panel p-2"
      onContextMenu={(e) => {
        // Right-click on empty sidebar space.
        if (e.target === e.currentTarget) {
          e.preventDefault();
          setMenu({
            x: e.clientX,
            y: e.clientY,
            items: [
              { label: '새 슬라이드', onClick: () => addSlide(slides.length) },
              {
                label: '붙여넣기',
                shortcut: '⌘V',
                disabled: slideClipboard.isEmpty(),
                onClick: () => pasteSlides(slides.length - 1),
              },
            ],
          });
        }
      }}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          data-testid={`slide-thumb-${slide.id}`}
          onMouseDown={(e) => {
            if (e.button === 0 && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
              pressRef.current = { index: i, x: e.clientX, y: e.clientY };
              didDragRef.current = false;
            }
          }}
          onMouseEnter={() => {
            if (dragIndex !== null) setOverIndex(i);
          }}
          onClick={(e) => onSlideClick(slide, i, e)}
          onContextMenu={(e) => openMenu(slide, i, e)}
          className={`group relative cursor-pointer rounded-ui-sm border ${
            slide.id === currentSlideId ? 'border-ui-accent' : 'border-ui-border'
          } ${multiSelected && selectedSlideIds.includes(slide.id) ? 'ring-2 ring-ui-accent' : ''} ${
            overIndex === i && dragIndex !== null && dragIndex !== i ? 'ring-2 ring-ui-accent' : ''
          }`}
        >
          <div className="pointer-events-none h-[83px] w-[147px] overflow-hidden rounded-ui-sm bg-white">
            <Thumb slide={slide} />
          </div>
          <div className="absolute bottom-0.5 left-1 rounded bg-black/50 px-1 text-[10px] text-white">
            {i + 1}
          </div>
          <div className="absolute top-0.5 right-0.5 hidden gap-0.5 group-hover:flex">
            <button
              title="Duplicate slide"
              data-testid={`slide-duplicate-${slide.id}`}
              className="rounded bg-black/60 px-1 text-[10px] text-white hover:bg-black/80"
              onClick={(e) => {
                e.stopPropagation();
                duplicateSlides([slide], i);
              }}
            >
              ⧉
            </button>
            <button
              title="Delete slide"
              data-testid={`slide-delete-${slide.id}`}
              className="rounded bg-black/60 px-1 text-[10px] text-white hover:bg-ui-danger"
              onClick={(e) => {
                e.stopPropagation();
                removeSlides([slide]);
              }}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
      {multiSelected && (
        <div
          data-testid="slides-multi-bar"
          className="flex flex-col gap-1 rounded-ui-sm border border-ui-accent bg-ui-accent-soft/30 p-1.5"
        >
          <span className="text-[10px] text-ui-accent">{selectedSlideIds.length} slides selected</span>
          <div className="flex gap-1">
            <button
              data-testid="slides-duplicate"
              className="flex-1 rounded bg-ui-panel-2 px-1 py-0.5 text-[10px] hover:text-ui-accent"
              onClick={() => {
                const ordered = slides.filter((s) => selectedSlideIds.includes(s.id));
                duplicateSlides(ordered, slides.length - 1);
              }}
            >
              ⧉ Duplicate
            </button>
            <button
              data-testid="slides-delete"
              className="flex-1 rounded bg-ui-panel-2 px-1 py-0.5 text-[10px] hover:text-ui-danger"
              onClick={() => removeSlides(slides.filter((s) => selectedSlideIds.includes(s.id)))}
            >
              ✕ Delete
            </button>
          </div>
        </div>
      )}
      <button
        data-testid="slide-add"
        onClick={() => addSlide(slides.length)}
        className="rounded-ui-sm border border-dashed border-ui-border py-2 text-sm text-ui-text-dim hover:border-ui-accent hover:text-ui-accent"
      >
        + Slide
      </button>
      {menu && <ContextMenu menu={menu} onClose={() => setMenu(null)} />}
    </div>
  );
}
