import { z } from 'zod';
import { elementSchema, slideSchema } from './validate.js';
import type { Deck, DeckElement, DeckMeta, Slide } from './types.js';

/**
 * Ops are the single write vocabulary shared by human edits and agent
 * apply_ops. Every op names its target ids explicitly (decision D2).
 * A patch value of `null` removes the key.
 */

const slidePatchSchema = z
  .object({
    name: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    layout: z.string().nullable().optional(),
    background: z.string().nullable().optional(),
  })
  .strict();

const elementPatchSchema = z
  .object({
    x: z.number().finite().optional(),
    y: z.number().finite().optional(),
    w: z.number().finite().min(1).optional(),
    h: z.number().finite().min(1).optional(),
    opacity: z.number().min(0).max(1).nullable().optional(),
    name: z.string().nullable().optional(),
    text: z.string().optional(),
    style: z.record(z.unknown()).nullable().optional(),
    src: z.string().optional(),
    fit: z.enum(['cover', 'contain', 'fill']).nullable().optional(),
    radius: z.number().min(0).nullable().optional(),
    alt: z.string().nullable().optional(),
    shape: z.enum(['rect', 'ellipse', 'line']).optional(),
    fill: z.string().nullable().optional(),
    stroke: z.object({ color: z.string(), width: z.number().min(0) }).nullable().optional(),
    html: z.string().optional(),
  })
  .strict();

export const opSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('add_slide'), slide: slideSchema, index: z.number().int().min(0).optional() }).strict(),
  z.object({ type: z.literal('remove_slide'), slideId: z.string() }).strict(),
  z.object({ type: z.literal('move_slide'), slideId: z.string(), index: z.number().int().min(0) }).strict(),
  z.object({ type: z.literal('update_slide'), slideId: z.string(), patch: slidePatchSchema }).strict(),
  z
    .object({
      type: z.literal('add_element'),
      slideId: z.string(),
      element: elementSchema,
      index: z.number().int().min(0).optional(),
    })
    .strict(),
  z.object({ type: z.literal('remove_element'), slideId: z.string(), elementId: z.string() }).strict(),
  z
    .object({
      type: z.literal('update_element'),
      slideId: z.string(),
      elementId: z.string(),
      patch: elementPatchSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('reorder_element'),
      slideId: z.string(),
      elementId: z.string(),
      index: z.number().int().min(0),
    })
    .strict(),
  z.object({ type: z.literal('set_theme'), theme: z.string().min(1) }).strict(),
  z
    .object({
      type: z.literal('update_meta'),
      patch: z.object({ title: z.string().optional(), theme: z.string().optional() }).strict(),
    })
    .strict(),
]);

export type Op = z.infer<typeof opSchema>;
export type SlidePatch = z.infer<typeof slidePatchSchema>;
export type ElementPatch = z.infer<typeof elementPatchSchema>;

export class OpError extends Error {
  constructor(
    message: string,
    readonly opIndex: number,
  ) {
    super(message);
    this.name = 'OpError';
  }
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function findSlide(deck: Deck, slideId: string, opIndex: number): { slide: Slide; index: number } {
  const index = deck.slides.findIndex((s) => s.id === slideId);
  if (index === -1) throw new OpError(`slide "${slideId}" not found`, opIndex);
  return { slide: deck.slides[index]!, index };
}

function findElement(
  deck: Deck,
  slideId: string,
  elementId: string,
  opIndex: number,
): { slide: Slide; element: DeckElement; index: number } {
  const { slide } = findSlide(deck, slideId, opIndex);
  const index = slide.elements.findIndex((e) => e.id === elementId);
  if (index === -1) throw new OpError(`element "${elementId}" not found on slide "${slideId}"`, opIndex);
  return { slide, element: slide.elements[index]!, index };
}

function applyPatch<T extends object>(target: T, patch: Record<string, unknown>): Record<string, unknown> {
  const obj = target as Record<string, unknown>;
  const inverse: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    inverse[key] = key in obj && obj[key] !== undefined ? clone(obj[key]) : null;
    if (value === null) {
      delete obj[key];
    } else {
      obj[key] = clone(value);
    }
  }
  return inverse;
}

export interface ApplyResult {
  deck: Deck;
  /** Ops that revert the batch, in reverse order, ready to apply as-is. */
  inverseOps: Op[];
}

/**
 * Applies a batch of ops atomically to a cloned deck. Throws OpError (with
 * the failing op index) without mutating the input on any failure.
 */
export function applyOps(deck: Deck, ops: Op[]): ApplyResult {
  const next = clone(deck);
  const inverse: Op[] = [];

  ops.forEach((op, i) => {
    switch (op.type) {
      case 'add_slide': {
        if (next.slides.some((s) => s.id === op.slide.id)) {
          throw new OpError(`slide id "${op.slide.id}" already exists`, i);
        }
        const index = Math.min(op.index ?? next.slides.length, next.slides.length);
        next.slides.splice(index, 0, clone(op.slide) as Slide);
        inverse.push({ type: 'remove_slide', slideId: op.slide.id });
        break;
      }
      case 'remove_slide': {
        const { slide, index } = findSlide(next, op.slideId, i);
        next.slides.splice(index, 1);
        inverse.push({ type: 'add_slide', slide: clone(slide), index });
        break;
      }
      case 'move_slide': {
        const { slide, index } = findSlide(next, op.slideId, i);
        const to = Math.min(op.index, next.slides.length - 1);
        next.slides.splice(index, 1);
        next.slides.splice(to, 0, slide);
        inverse.push({ type: 'move_slide', slideId: op.slideId, index });
        break;
      }
      case 'update_slide': {
        const { slide } = findSlide(next, op.slideId, i);
        const inversePatch = applyPatch(slide, op.patch as Record<string, unknown>);
        inverse.push({ type: 'update_slide', slideId: op.slideId, patch: inversePatch as SlidePatch });
        break;
      }
      case 'add_element': {
        const { slide } = findSlide(next, op.slideId, i);
        const exists = next.slides.some((s) => s.elements.some((e) => e.id === op.element.id));
        if (exists) throw new OpError(`element id "${op.element.id}" already exists`, i);
        const index = Math.min(op.index ?? slide.elements.length, slide.elements.length);
        slide.elements.splice(index, 0, clone(op.element) as DeckElement);
        inverse.push({ type: 'remove_element', slideId: op.slideId, elementId: op.element.id });
        break;
      }
      case 'remove_element': {
        const { slide, element, index } = findElement(next, op.slideId, op.elementId, i);
        slide.elements.splice(index, 1);
        inverse.push({ type: 'add_element', slideId: op.slideId, element: clone(element), index });
        break;
      }
      case 'update_element': {
        const { element } = findElement(next, op.slideId, op.elementId, i);
        const inversePatch = applyPatch(element, op.patch as Record<string, unknown>);
        // Re-validate the patched element to keep the deck schema-valid.
        const check = elementSchema.safeParse(element);
        if (!check.success) {
          throw new OpError(
            `patch makes element "${op.elementId}" invalid: ${check.error.issues
              .map((zi) => `${zi.path.join('.')}: ${zi.message}`)
              .join('; ')}`,
            i,
          );
        }
        inverse.push({
          type: 'update_element',
          slideId: op.slideId,
          elementId: op.elementId,
          patch: inversePatch as ElementPatch,
        });
        break;
      }
      case 'reorder_element': {
        const { slide, element, index } = findElement(next, op.slideId, op.elementId, i);
        const to = Math.min(op.index, slide.elements.length - 1);
        slide.elements.splice(index, 1);
        slide.elements.splice(to, 0, element);
        inverse.push({ type: 'reorder_element', slideId: op.slideId, elementId: op.elementId, index });
        break;
      }
      case 'set_theme': {
        const prev = next.meta.theme ?? next.meta.designSet;
        next.meta.theme = op.theme;
        inverse.push({ type: 'set_theme', theme: prev });
        break;
      }
      case 'update_meta': {
        const inversePatch = applyPatch(next.meta as unknown as DeckMeta, op.patch as Record<string, unknown>);
        inverse.push({ type: 'update_meta', patch: inversePatch as { title?: string; theme?: string } });
        break;
      }
    }
  });

  inverse.reverse();
  return { deck: next, inverseOps: inverse };
}

export interface OpTargets {
  /** Element ids the op writes to. */
  elementIds: string[];
  /** Slide ids the op writes to (owning slide for element ops). */
  slideIds: string[];
  /** True when the op affects the whole deck (theme, meta, slide add/order). */
  deckLevel: boolean;
}

/** What an op touches — used for blast-radius enforcement (D2). */
export function opTargets(op: Op): OpTargets {
  switch (op.type) {
    case 'add_slide':
      return { elementIds: [], slideIds: [], deckLevel: true };
    case 'remove_slide':
    case 'move_slide':
    case 'update_slide':
      return { elementIds: [], slideIds: [op.slideId], deckLevel: false };
    case 'add_element':
      return { elementIds: [], slideIds: [op.slideId], deckLevel: false };
    case 'remove_element':
    case 'update_element':
    case 'reorder_element':
      return { elementIds: [op.elementId], slideIds: [op.slideId], deckLevel: false };
    case 'set_theme':
    case 'update_meta':
      return { elementIds: [], slideIds: [], deckLevel: true };
  }
}

export interface PinnedSelection {
  /** Pinned element ids (with their owning slide). */
  elements: { slideId: string; elementId: string }[];
  /** Pinned whole slides. */
  slideIds: string[];
  /** User note attached to the pin. */
  note?: string;
}

export interface BlastRadiusViolation {
  opIndex: number;
  reason: string;
}

/**
 * Blast-radius rule (D2): with a pinned selection, ops outside the pin are
 * rejected. Without a pin, the whole deck is writable.
 */
export function checkBlastRadius(ops: Op[], pin: PinnedSelection | null): BlastRadiusViolation[] {
  if (!pin || (pin.elements.length === 0 && pin.slideIds.length === 0)) return [];
  const pinnedElements = new Set(pin.elements.map((p) => p.elementId));
  const pinnedSlides = new Set(pin.slideIds);
  const violations: BlastRadiusViolation[] = [];

  ops.forEach((op, i) => {
    const t = opTargets(op);
    if (t.deckLevel) {
      violations.push({ opIndex: i, reason: `${op.type} affects the whole deck but a selection is pinned` });
      return;
    }
    if (t.elementIds.length > 0) {
      const ok =
        t.elementIds.every((id) => pinnedElements.has(id)) ||
        t.slideIds.every((id) => pinnedSlides.has(id));
      if (!ok) {
        violations.push({
          opIndex: i,
          reason: `element "${t.elementIds.join(', ')}" is outside the pinned selection`,
        });
      }
      return;
    }
    // Slide-scoped op (add_element / slide updates): requires the slide pinned.
    const ok = t.slideIds.every((id) => pinnedSlides.has(id));
    if (!ok) {
      violations.push({
        opIndex: i,
        reason: `slide "${t.slideIds.join(', ')}" is outside the pinned selection`,
      });
    }
  });

  return violations;
}
