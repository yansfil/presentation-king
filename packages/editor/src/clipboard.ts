import { newElementId, newSlideId, type DeckElement, type EditorSlide } from '@presentation-king/schema';

/**
 * In-app clipboard (Cmd+C/X/V, context menus) with two scopes that mirror
 * the selection model: canvas ELEMENTS when elements are selected, SLIDES
 * when only a slide is selected. Copies also write a `pk-elements:`/
 * `pk-slides:` marker into the OS clipboard so paste works across tabs;
 * the OS paste event stays the entry point for external content (images).
 */
let elementBuffer: DeckElement[] = [];
let slideBuffer: EditorSlide[] = [];
let lastKind: 'elements' | 'slides' | null = null;

/** Fresh slide + element ids so a paste never collides with the original. */
export function regenerateSlideIds(slide: EditorSlide): EditorSlide {
  const copy = structuredClone(slide) as EditorSlide;
  copy.id = newSlideId();
  copy.elements = copy.elements.map((el) => ({
    ...el,
    id: `${el.id.split('-')[0]}-${Math.random().toString(36).slice(2, 10)}`,
  }));
  return copy;
}

export function lastCopiedKind(): 'elements' | 'slides' | null {
  return lastKind;
}

export const elementClipboard = {
  set(elements: DeckElement[]): void {
    elementBuffer = elements.map((el) => structuredClone(el));
    lastKind = 'elements';
  },
  isEmpty(): boolean {
    return elementBuffer.length === 0;
  },
  /** Fresh ids + slight offset so a paste never lands invisibly on the original. */
  take(offset = 16): DeckElement[] {
    return elementBuffer.map((el) => ({
      ...structuredClone(el),
      id: newElementId(),
      x: el.x + offset,
      y: el.y + offset,
    }));
  },
};

export const slideClipboard = {
  set(slides: EditorSlide[]): void {
    slideBuffer = slides.map((s) => structuredClone(s));
    lastKind = 'slides';
  },
  isEmpty(): boolean {
    return slideBuffer.length === 0;
  },
  take(): EditorSlide[] {
    return slideBuffer.map(regenerateSlideIds);
  },
};
