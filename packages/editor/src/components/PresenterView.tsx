import { useCallback, useEffect, useRef, useState } from 'react';
import { renderSlide, SLIDE_BASE_CSS } from '@presentation-king/renderer';
import { useEditor } from '../state';

/**
 * Presenter view (R11/AC11): current slide, next slide preview, and notes,
 * synced with play mode via BroadcastChannel. Opened as a second window.
 */
export default function PresenterView() {
  const editor = useEditor();
  const { deck } = editor;
  const [index, setIndex] = useState(0);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const count = deck?.slides.length ?? 0;

  // Slides can be deleted from the editor while presenting: keep the index
  // valid instead of crashing on a stale one (R2-03).
  useEffect(() => {
    if (count > 0 && index > count - 1) setIndex(count - 1);
  }, [count, index]);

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') go(index + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  if (!deck || count === 0) {
    return (
      <div
        data-testid="presenter-view"
        className="flex h-screen items-center justify-center bg-ui-bg text-ui-text-dim"
      >
        No slides to present.
      </div>
    );
  }
  const safeIndex = Math.min(index, count - 1);
  const slide = deck.slides[safeIndex]!;
  const next = deck.slides[safeIndex + 1] ?? null;

  return (
    <div className="flex h-screen flex-col gap-3 bg-ui-bg p-4 text-ui-text" data-testid="presenter-view">
      <style>{SLIDE_BASE_CSS}</style>
      <div className="flex items-center gap-3 text-sm text-ui-text-dim">
        <span className="font-semibold text-ui-text">Presenter</span>
        <span data-testid="presenter-counter">
          {safeIndex + 1} / {count}
        </span>
        <span className="text-xs">←/→ to navigate (synced with play mode)</span>
      </div>
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-[2] flex-col gap-2">
          <div className="text-[11px] tracking-wide text-ui-text-dim uppercase">Current</div>
          <div className="relative w-full overflow-hidden rounded-ui border border-ui-border" style={{ aspectRatio: '16/9' }}>
            <ScaledSlide html={renderSlide(deck, slide, { mode: 'export', assetBase: '/assets-deck/' })} />
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="text-[11px] tracking-wide text-ui-text-dim uppercase">Next</div>
          <div
            className="relative w-full overflow-hidden rounded-ui border border-ui-border"
            style={{ aspectRatio: '16/9' }}
            data-testid="presenter-next"
          >
            {next ? (
              <ScaledSlide html={renderSlide(deck, next, { mode: 'export', assetBase: '/assets-deck/' })} />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-ui-text-dim">
                End of deck
              </div>
            )}
          </div>
          <div className="text-[11px] tracking-wide text-ui-text-dim uppercase">Notes</div>
          <div
            className="min-h-0 flex-1 overflow-y-auto rounded-ui border border-ui-border bg-ui-panel p-3 text-sm whitespace-pre-wrap"
            data-testid="presenter-notes"
          >
            {slide.notes?.trim() || <span className="text-ui-text-dim">No notes for this slide.</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

function ScaledSlide({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setScale(el.getBoundingClientRect().width / 1280);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute top-0 left-0 origin-top-left"
      style={{ transform: `scale(${scale})`, width: 1280, height: 720 }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
