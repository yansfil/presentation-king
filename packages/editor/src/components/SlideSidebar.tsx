import { useMemo, useState } from 'react';
import { newSlideId, type EditorSlide } from '@presentation-king/schema';
import { renderSlide } from '@presentation-king/renderer';
import { useEditor } from '../state';

const THUMB_SCALE = 0.115;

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

export default function SlideSidebar() {
  const editor = useEditor();
  const { deck, currentSlideId, setCurrentSlideId, applyOps, selectedSlideIds, setSelectedSlideIds } =
    editor;
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const dragging = dragIndex !== null;

  if (!deck) return null;
  const slides = deck.slides;

  const addSlide = () => {
    const slide: EditorSlide = { id: newSlideId(), elements: [] };
    void applyOps(
      [{ type: 'add_slide', slide: slide as never, index: slides.length }],
      'Add slide',
    ).then((ok) => ok && setCurrentSlideId(slide.id));
  };

  const duplicateSlide = (slide: EditorSlide, index: number) => {
    const copy = structuredClone(slide) as EditorSlide;
    copy.id = newSlideId();
    copy.elements = copy.elements.map((el) => ({
      ...el,
      id: `${el.id.split('-')[0]}-${Math.random().toString(36).slice(2, 10)}`,
    }));
    void applyOps([{ type: 'add_slide', slide: copy as never, index: index + 1 }], 'Duplicate slide');
  };

  const removeSlide = (slide: EditorSlide) => {
    void applyOps([{ type: 'remove_slide', slideId: slide.id }], 'Delete slide').then(
      (ok) => ok && editor.toast('슬라이드를 삭제했어요 — Undo(↺)로 되돌릴 수 있어요'),
    );
  };

  const onDrop = (to: number) => {
    if (dragIndex === null || dragIndex === to) return;
    const slide = slides[dragIndex]!;
    void applyOps([{ type: 'move_slide', slideId: slide.id, index: to }], 'Reorder slides');
  };

  return (
    <div
      data-testid="slide-sidebar"
      className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-ui-border bg-ui-panel p-2"
    >
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          data-testid={`slide-thumb-${slide.id}`}
          onMouseDown={(e) => {
            if (e.button === 0 && !e.shiftKey) setDragIndex(i);
          }}
          onMouseEnter={() => {
            if (dragging) setOverIndex(i);
          }}
          onMouseUp={() => {
            if (dragging && overIndex !== null) onDrop(overIndex);
            setDragIndex(null);
            setOverIndex(null);
          }}
          onClick={(e) => {
            if (e.shiftKey) {
              // Shift+click toggles slide multi-selection.
              setSelectedSlideIds(
                selectedSlideIds.includes(slide.id)
                  ? selectedSlideIds.filter((id) => id !== slide.id)
                  : [...selectedSlideIds, slide.id],
              );
            } else {
              setCurrentSlideId(slide.id);
            }
          }}
          className={`group relative cursor-pointer rounded-ui-sm border ${
            slide.id === currentSlideId ? 'border-ui-accent' : 'border-ui-border'
          } ${selectedSlideIds.length > 1 && selectedSlideIds.includes(slide.id) ? 'ring-2 ring-ui-accent' : ''} ${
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
                duplicateSlide(slide, i);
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
                removeSlide(slide);
              }}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
      {selectedSlideIds.length > 1 && (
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
                const copies = ordered.map((s) => {
                  const copy = structuredClone(s) as EditorSlide;
                  copy.id = newSlideId();
                  copy.elements = copy.elements.map((el) => ({
                    ...el,
                    id: `${el.id.split('-')[0]}-${Math.random().toString(36).slice(2, 10)}`,
                  }));
                  return copy;
                });
                void applyOps(
                  copies.map((slide) => ({ type: 'add_slide', slide: slide as never })),
                  'Duplicate slides',
                ).then((ok) => ok && setSelectedSlideIds(copies.map((c) => c.id)));
              }}
            >
              ⧉ Duplicate
            </button>
            <button
              data-testid="slides-delete"
              className="flex-1 rounded bg-ui-panel-2 px-1 py-0.5 text-[10px] hover:text-ui-danger"
              onClick={() => {
                void applyOps(
                  selectedSlideIds.map((slideId) => ({ type: 'remove_slide', slideId })),
                  'Delete slides',
                ).then((ok) => {
                  if (ok) {
                    setSelectedSlideIds([]);
                    editor.toast(
                      `슬라이드 ${selectedSlideIds.length}장을 삭제했어요 — Undo(↺)로 되돌릴 수 있어요`,
                    );
                  }
                });
              }}
            >
              ✕ Delete
            </button>
          </div>
        </div>
      )}
      <button
        data-testid="slide-add"
        onClick={addSlide}
        className="rounded-ui-sm border border-dashed border-ui-border py-2 text-sm text-ui-text-dim hover:border-ui-accent hover:text-ui-accent"
      >
        + Slide
      </button>
    </div>
  );
}
