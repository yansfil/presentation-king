import { newElementId, type DeckElement } from '@presentation-king/schema';

/**
 * In-app element clipboard (Cmd+C/X/V, context menu). Deliberately separate
 * from the OS clipboard: the OS paste event is reserved for external content
 * (image files, URLs) while element copy/paste stays instant and lossless.
 */
let buffer: DeckElement[] = [];

export const elementClipboard = {
  set(elements: DeckElement[]): void {
    buffer = elements.map((el) => structuredClone(el));
  },
  isEmpty(): boolean {
    return buffer.length === 0;
  },
  /** Fresh ids + slight offset so a paste never lands invisibly on the original. */
  take(offset = 16): DeckElement[] {
    return buffer.map((el) => ({
      ...structuredClone(el),
      id: newElementId(),
      x: el.x + offset,
      y: el.y + offset,
    }));
  },
};
