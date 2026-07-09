import { useCallback, useEffect, useRef, useState } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@presentation-king/schema';
import { renderSlide, SLIDE_BASE_CSS } from '@presentation-king/renderer';
import { useEditor } from '../state';

/** Play mode (R11/AC11): fullscreen + keyboard navigation. */
export default function PlayMode() {
  const editor = useEditor();
  const { deck } = editor;
  const [index, setIndex] = useState(() =>
    Math.max(0, deck?.slides.findIndex((s) => s.id === editor.currentSlideId) ?? 0),
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const count = deck?.slides.length ?? 0;

  // Slides can be deleted while playing (agent op, another window): clamp
  // the index and leave play mode when nothing is left (R2-03).
  useEffect(() => {
    if (count === 0) {
      editor.setViewMode('edit');
    } else if (index > count - 1) {
      setIndex(count - 1);
    }
  }, [count, index, editor]);

  const go = useCallback(
    (next: number, broadcast = true) => {
      const clamped = Math.max(0, Math.min(count - 1, next));
      setIndex(clamped);
      if (broadcast) channelRef.current?.postMessage({ type: 'goto', index: clamped });
    },
    [count],
  );

  useEffect(() => {
    const channel = new BroadcastChannel('pk-present');
    channelRef.current = channel;
    channel.onmessage = (e) => {
      if (e.data?.type === 'goto') go(e.data.index as number, false);
    };
    return () => channel.close();
  }, [go]);

  useEffect(() => {
    const el = rootRef.current;
    el?.requestFullscreen?.().catch(() => undefined);
    const fit = () =>
      setScale(Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT));
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') go(index + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(index - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(count - 1);
      else if (e.key === 'Escape') editor.setViewMode('edit');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, count, editor]);

  if (!deck || count === 0) return null;
  const slide = deck.slides[Math.min(index, count - 1)]!;

  return (
    <div
      ref={rootRef}
      data-testid="play-mode"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
      onClick={(e) => go(e.clientX > window.innerWidth / 2 ? index + 1 : index - 1)}
    >
      <style>{SLIDE_BASE_CSS}</style>
      <div
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
        data-testid="play-slide"
        data-slide-index={index}
        dangerouslySetInnerHTML={{
          __html: renderSlide(deck, slide, { mode: 'export', assetBase: '/assets-deck/' }),
        }}
      />
      <div className="absolute right-4 bottom-3 text-xs text-white/50" data-testid="play-counter">
        {index + 1} / {count}
      </div>
      <button
        className="absolute top-3 right-4 text-sm text-white/60 hover:text-white"
        data-testid="play-exit"
        onClick={(e) => {
          e.stopPropagation();
          editor.setViewMode('edit');
        }}
      >
        ✕ Exit
      </button>
    </div>
  );
}
