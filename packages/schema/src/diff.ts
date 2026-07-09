import type { Deck, DeckElement, Slide } from './types.js';

/**
 * Semantic deck diff. The server derives `before` from the shared edit event
 * log (checkpoint snapshots / inverse replay), so this is the single diff
 * used by the user-change digest (AC6) and the diff view (AC14).
 */

export type ElementChangeKind =
  | 'added'
  | 'removed'
  | 'moved'
  | 'resized'
  | 'style'
  | 'text'
  | 'content'
  | 'reordered';

export interface ElementChange {
  elementId: string;
  slideId: string;
  elementType: string;
  kinds: ElementChangeKind[];
  /** Human-readable one-liner, e.g. "moved (120,80 → 160,80)". */
  summary: string;
}

export type SlideChangeKind = 'added' | 'removed' | 'moved' | 'updated';

export interface SlideChange {
  slideId: string;
  kinds: SlideChangeKind[];
  summary: string;
}

export interface DeckChangeSummary {
  elements: ElementChange[];
  slides: SlideChange[];
  /** Deck-level changes like theme/title switches. */
  deck: string[];
  isEmpty: boolean;
}

function indexElements(deck: Deck): Map<string, { el: DeckElement; slide: Slide; order: number }> {
  const map = new Map<string, { el: DeckElement; slide: Slide; order: number }>();
  for (const slide of deck.slides) {
    slide.elements.forEach((el, order) => map.set(el.id, { el, slide, order }));
  }
  return map;
}

function stylePropsOf(el: DeckElement): Record<string, unknown> {
  const { id: _id, x: _x, y: _y, w: _w, h: _h, name: _n, ...rest } = el as unknown as Record<string, unknown>;
  delete rest.text;
  delete rest.html;
  delete rest.src;
  return rest;
}

function contentOf(el: DeckElement): unknown {
  switch (el.type) {
    case 'text':
      return el.text;
    case 'image':
      return el.src;
    case 'html-embed':
      return el.html;
    case 'shape':
      return el.shape;
  }
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function diffDecks(before: Deck, after: Deck): DeckChangeSummary {
  const elements: ElementChange[] = [];
  const slides: SlideChange[] = [];
  const deckChanges: string[] = [];

  const beforeTheme = before.meta.theme ?? before.meta.designSet;
  const afterTheme = after.meta.theme ?? after.meta.designSet;
  if (beforeTheme !== afterTheme) deckChanges.push(`theme: ${beforeTheme} → ${afterTheme}`);
  if (before.meta.title !== after.meta.title)
    deckChanges.push(`title: "${before.meta.title}" → "${after.meta.title}"`);

  const beforeSlides = new Map(before.slides.map((s, i) => [s.id, { slide: s, index: i }]));
  const afterSlides = new Map(after.slides.map((s, i) => [s.id, { slide: s, index: i }]));

  for (const [id, b] of beforeSlides) {
    const a = afterSlides.get(id);
    if (!a) {
      slides.push({ slideId: id, kinds: ['removed'], summary: `slide removed (was #${b.index + 1})` });
      continue;
    }
    const kinds: SlideChangeKind[] = [];
    const parts: string[] = [];
    if (a.index !== b.index) {
      kinds.push('moved');
      parts.push(`#${b.index + 1} → #${a.index + 1}`);
    }
    const bs = b.slide;
    const as = a.slide;
    if (
      bs.name !== as.name ||
      bs.notes !== as.notes ||
      bs.layout !== as.layout ||
      bs.background !== as.background
    ) {
      kinds.push('updated');
      if (bs.notes !== as.notes) parts.push('notes');
      if (bs.name !== as.name) parts.push('name');
      if (bs.layout !== as.layout) parts.push('layout');
      if (bs.background !== as.background) parts.push('background');
    }
    if (kinds.length > 0) {
      slides.push({ slideId: id, kinds, summary: `slide ${kinds.join('+')} (${parts.join(', ')})` });
    }
  }
  for (const [id, a] of afterSlides) {
    if (!beforeSlides.has(id)) {
      slides.push({ slideId: id, kinds: ['added'], summary: `slide added at #${a.index + 1}` });
    }
  }

  const beforeEls = indexElements(before);
  const afterEls = indexElements(after);

  for (const [id, b] of beforeEls) {
    const a = afterEls.get(id);
    if (!a) {
      // Skip elements that vanished because their whole slide was removed.
      if (!afterSlides.has(b.slide.id)) continue;
      elements.push({
        elementId: id,
        slideId: b.slide.id,
        elementType: b.el.type,
        kinds: ['removed'],
        summary: `${b.el.type} removed`,
      });
      continue;
    }
    const kinds: ElementChangeKind[] = [];
    const parts: string[] = [];
    if (b.el.x !== a.el.x || b.el.y !== a.el.y) {
      kinds.push('moved');
      parts.push(`(${b.el.x},${b.el.y}) → (${a.el.x},${a.el.y})`);
    }
    if (b.el.w !== a.el.w || b.el.h !== a.el.h) {
      kinds.push('resized');
      parts.push(`${b.el.w}×${b.el.h} → ${a.el.w}×${a.el.h}`);
    }
    if (!same(stylePropsOf(b.el), stylePropsOf(a.el))) {
      kinds.push('style');
      parts.push('style');
    }
    if (!same(contentOf(b.el), contentOf(a.el))) {
      kinds.push(b.el.type === 'text' ? 'text' : 'content');
      parts.push(b.el.type === 'text' ? 'text' : 'content');
    }
    if (b.slide.id !== a.slide.id) {
      kinds.push('moved');
      parts.push(`slide ${b.slide.id} → ${a.slide.id}`);
    } else if (b.order !== a.order) {
      kinds.push('reordered');
      parts.push(`z ${b.order} → ${a.order}`);
    }
    if (kinds.length > 0) {
      elements.push({
        elementId: id,
        slideId: a.slide.id,
        elementType: a.el.type,
        kinds: [...new Set(kinds)],
        summary: `${a.el.type} ${[...new Set(kinds)].join('+')}: ${parts.join(', ')}`,
      });
    }
  }
  for (const [id, a] of afterEls) {
    if (!beforeEls.has(id)) {
      // Skip elements that appeared because their whole slide was added.
      if (!beforeSlides.has(a.slide.id)) continue;
      elements.push({
        elementId: id,
        slideId: a.slide.id,
        elementType: a.el.type,
        kinds: ['added'],
        summary: `${a.el.type} added`,
      });
    }
  }

  return {
    elements,
    slides,
    deck: deckChanges,
    isEmpty: elements.length === 0 && slides.length === 0 && deckChanges.length === 0,
  };
}

/** Compact digest lines for agents (AC6): element id + change kinds. */
export function formatDigest(summary: DeckChangeSummary): string[] {
  const lines: string[] = [];
  for (const d of summary.deck) lines.push(`deck: ${d}`);
  for (const s of summary.slides) lines.push(`slide ${s.slideId}: ${s.kinds.join(', ')}`);
  for (const e of summary.elements)
    lines.push(`element ${e.elementId} (${e.elementType}, slide ${e.slideId}): ${e.kinds.join(', ')}`);
  return lines;
}
