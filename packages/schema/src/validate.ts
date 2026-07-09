import { z } from 'zod';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  type BrokenElement,
  type Deck,
  type DeckElement,
  type EditorDeck,
  type EditorSlide,
  isTokenRef,
  tokenName,
} from './types.js';

const finite = z.number().finite();
const coord = finite.min(-100_000).max(100_000);
const size = finite.min(1).max(100_000);

const colorValue = z
  .string()
  .refine((v) => isTokenRef(v) || /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v), {
    message: 'color must be "token:<name>" or a hex value like #1a2b3c',
  });

const textStyle = z
  .object({
    token: z.string().min(1).optional(),
    color: colorValue.optional(),
    fontSize: finite.min(4).max(600).optional(),
    fontWeight: finite.min(100).max(1000).optional(),
    align: z.enum(['left', 'center', 'right']).optional(),
    lineHeight: finite.min(0.5).max(4).optional(),
    italic: z.boolean().optional(),
  })
  .strict();

const elementBase = {
  id: z.string().min(1),
  x: coord,
  y: coord,
  w: size,
  h: size,
  opacity: finite.min(0).max(1).optional(),
  name: z.string().optional(),
};

const textElement = z
  .object({
    ...elementBase,
    type: z.literal('text'),
    text: z.string(),
    style: textStyle.optional(),
  })
  .strict();

const imageElement = z
  .object({
    ...elementBase,
    type: z.literal('image'),
    src: z.string().min(1),
    fit: z.enum(['cover', 'contain', 'fill']).optional(),
    radius: finite.min(0).optional(),
    alt: z.string().optional(),
  })
  .strict();

const shapeElement = z
  .object({
    ...elementBase,
    type: z.literal('shape'),
    shape: z.enum(['rect', 'ellipse', 'line']),
    fill: colorValue.optional(),
    stroke: z.object({ color: colorValue, width: finite.min(0).max(200) }).strict().optional(),
    radius: finite.min(0).optional(),
  })
  .strict();

const htmlEmbedElement = z
  .object({
    ...elementBase,
    type: z.literal('html-embed'),
    html: z.string(),
  })
  .strict();

export const elementSchema = z.discriminatedUnion('type', [
  textElement,
  imageElement,
  shapeElement,
  htmlEmbedElement,
]);

export const slideSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().optional(),
    notes: z.string().optional(),
    layout: z.string().optional(),
    background: colorValue.optional(),
    elements: z.array(elementSchema),
  })
  .strict();

export const deckSchema = z
  .object({
    version: z.literal(1),
    meta: z
      .object({
        title: z.string(),
        designSet: z.string().min(1),
        theme: z.string().min(1).optional(),
      })
      .strict(),
    canvas: z
      .object({
        width: z.literal(CANVAS_WIDTH),
        height: z.literal(CANVAS_HEIGHT),
      })
      .strict(),
    slides: z.array(slideSchema),
  })
  .strict();

export interface DeckIssue {
  /** Location-specific path, e.g. "slides[2].elements[0].style.color". */
  path: string;
  message: string;
  slideId?: string;
  elementId?: string;
}

export interface ValidateOptions {
  /** Known color token names (without the "token:" prefix). */
  colorTokens?: Iterable<string>;
  /** Known element style dictionary keys, e.g. "heading-1". */
  styleTokens?: Iterable<string>;
  /** Known layout template ids. */
  layouts?: Iterable<string>;
  /** Known theme ids (design set ids). */
  themes?: Iterable<string>;
}

export interface ValidateResult {
  ok: boolean;
  deck?: Deck;
  issues: DeckIssue[];
}

function zodIssuesToDeckIssues(error: z.ZodError, data: unknown): DeckIssue[] {
  return error.issues.map((issue) => {
    const path = issue.path.reduce<string>(
      (acc, seg) => (typeof seg === 'number' ? `${acc}[${seg}]` : acc ? `${acc}.${seg}` : String(seg)),
      '',
    );
    const out: DeckIssue = { path: path || '(root)', message: issue.message };
    // Attach slide/element ids when the path points inside slides.
    if (typeof data === 'object' && data !== null) {
      const slideIdx = issue.path[0] === 'slides' ? (issue.path[1] as number | undefined) : undefined;
      if (typeof slideIdx === 'number') {
        const slide = (data as { slides?: unknown[] }).slides?.[slideIdx];
        if (slide && typeof slide === 'object') {
          const sid = (slide as { id?: unknown }).id;
          if (typeof sid === 'string') out.slideId = sid;
          const elIdx = issue.path[2] === 'elements' ? (issue.path[3] as number | undefined) : undefined;
          if (typeof elIdx === 'number') {
            const el = (slide as { elements?: unknown[] }).elements?.[elIdx];
            if (el && typeof el === 'object') {
              const eid = (el as { id?: unknown }).id;
              if (typeof eid === 'string') out.elementId = eid;
            }
          }
        }
      }
    }
    return out;
  });
}

function checkTokenRefs(deck: Deck, opts: ValidateOptions): DeckIssue[] {
  const issues: DeckIssue[] = [];
  const colorTokens = opts.colorTokens ? new Set(opts.colorTokens) : null;
  const styleTokens = opts.styleTokens ? new Set(opts.styleTokens) : null;
  const layouts = opts.layouts ? new Set(opts.layouts) : null;
  const themes = opts.themes ? new Set(opts.themes) : null;

  const checkColor = (value: string | undefined, path: string, slideId: string, elementId?: string) => {
    if (!value || !colorTokens) return;
    const name = tokenName(value);
    if (name !== null && !colorTokens.has(name)) {
      issues.push({ path, message: `unknown color token "${name}"`, slideId, elementId });
    }
  };

  if (themes && deck.meta.theme && !themes.has(deck.meta.theme)) {
    issues.push({ path: 'meta.theme', message: `unknown theme "${deck.meta.theme}"` });
  }

  deck.slides.forEach((slide, si) => {
    const sp = `slides[${si}]`;
    checkColor(slide.background, `${sp}.background`, slide.id);
    if (layouts && slide.layout && !layouts.has(slide.layout)) {
      issues.push({ path: `${sp}.layout`, message: `unknown layout "${slide.layout}"`, slideId: slide.id });
    }
    slide.elements.forEach((el, ei) => {
      const ep = `${sp}.elements[${ei}]`;
      if (el.type === 'text' && el.style) {
        if (styleTokens && el.style.token && !styleTokens.has(el.style.token)) {
          issues.push({
            path: `${ep}.style.token`,
            message: `unknown style token "${el.style.token}"`,
            slideId: slide.id,
            elementId: el.id,
          });
        }
        checkColor(el.style.color, `${ep}.style.color`, slide.id, el.id);
      }
      if (el.type === 'shape') {
        checkColor(el.fill, `${ep}.fill`, slide.id, el.id);
        checkColor(el.stroke?.color, `${ep}.stroke.color`, slide.id, el.id);
      }
    });
  });
  return issues;
}

function checkUniqueIds(deck: Deck): DeckIssue[] {
  const issues: DeckIssue[] = [];
  const seen = new Map<string, string>();
  deck.slides.forEach((slide, si) => {
    if (seen.has(slide.id)) {
      issues.push({
        path: `slides[${si}].id`,
        message: `duplicate id "${slide.id}" (also used by ${seen.get(slide.id)})`,
        slideId: slide.id,
      });
    }
    seen.set(slide.id, `slides[${si}]`);
    slide.elements.forEach((el, ei) => {
      if (seen.has(el.id)) {
        issues.push({
          path: `slides[${si}].elements[${ei}].id`,
          message: `duplicate id "${el.id}" (also used by ${seen.get(el.id)})`,
          slideId: slide.id,
          elementId: el.id,
        });
      }
      seen.set(el.id, `slides[${si}].elements[${ei}]`);
    });
  });
  return issues;
}

/**
 * Strict validation: structural schema + unique ids + (when token context is
 * provided) unknown-token detection. Returns location-specific issues.
 */
export function validateDeck(data: unknown, opts: ValidateOptions = {}): ValidateResult {
  const parsed = deckSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, issues: zodIssuesToDeckIssues(parsed.error, data) };
  }
  const deck = parsed.data as Deck;
  const issues = [...checkUniqueIds(deck), ...checkTokenRefs(deck, opts)];
  return { ok: issues.length === 0, deck, issues };
}

export interface LenientParseResult {
  deck: EditorDeck;
  issues: DeckIssue[];
  /** True when any slide or element had to be quarantined as broken. */
  hasBrokenContent: boolean;
}

let brokenCounter = 0;

function toBrokenElement(raw: unknown, errors: string[]): BrokenElement {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return {
    type: '__broken__',
    id: typeof obj.id === 'string' && obj.id ? obj.id : `broken-${++brokenCounter}`,
    x: num(obj.x, 40),
    y: num(obj.y, 40),
    w: Math.max(1, num(obj.w, 320)),
    h: Math.max(1, num(obj.h, 120)),
    errors,
    raw,
  };
}

/**
 * Lenient load used by the editor: never throws, never drops content.
 * Elements that fail validation are quarantined as BrokenElement so the
 * editor can render them as visibly broken without crashing (R1/AC1).
 */
export function parseDeckLenient(data: unknown, opts: ValidateOptions = {}): LenientParseResult {
  const issues: DeckIssue[] = [];
  let hasBrokenContent = false;
  const root = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;

  const metaRaw = (typeof root.meta === 'object' && root.meta !== null ? root.meta : {}) as Record<
    string,
    unknown
  >;
  const meta = {
    title: typeof metaRaw.title === 'string' ? metaRaw.title : 'Untitled deck',
    designSet: typeof metaRaw.designSet === 'string' ? metaRaw.designSet : 'minimal-light',
    theme: typeof metaRaw.theme === 'string' ? metaRaw.theme : undefined,
  };

  const slidesRaw = Array.isArray(root.slides) ? root.slides : [];
  if (!Array.isArray(root.slides)) {
    issues.push({ path: 'slides', message: 'slides must be an array' });
    hasBrokenContent = true;
  }

  const slides: EditorSlide[] = slidesRaw.map((slideRaw, si) => {
    const parsedSlide = slideSchema.safeParse(slideRaw);
    if (parsedSlide.success) {
      return parsedSlide.data as EditorSlide;
    }
    hasBrokenContent = true;
    const sObj = (typeof slideRaw === 'object' && slideRaw !== null ? slideRaw : {}) as Record<
      string,
      unknown
    >;
    const slideId = typeof sObj.id === 'string' && sObj.id ? sObj.id : `broken-slide-${si}`;
    const elementsRaw = Array.isArray(sObj.elements) ? sObj.elements : [];
    const elements = elementsRaw.map((elRaw) => {
      const parsedEl = elementSchema.safeParse(elRaw);
      if (parsedEl.success) return parsedEl.data as DeckElement;
      const errs = parsedEl.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
      issues.push(
        ...parsedEl.error.issues.map((i) => ({
          path: `slides[${si}].elements: ${i.path.join('.')}`,
          message: i.message,
          slideId,
        })),
      );
      return toBrokenElement(elRaw, errs);
    });
    // Record slide-level issues that are not element issues.
    for (const zi of parsedSlide.error.issues) {
      if (zi.path[0] !== 'elements' || zi.path.length <= 1) {
        issues.push({
          path: `slides[${si}]${zi.path.length ? '.' + zi.path.join('.') : ''}`,
          message: zi.message,
          slideId,
        });
      }
    }
    return {
      id: slideId,
      name: typeof sObj.name === 'string' ? sObj.name : undefined,
      notes: typeof sObj.notes === 'string' ? sObj.notes : undefined,
      layout: typeof sObj.layout === 'string' ? sObj.layout : undefined,
      background: typeof sObj.background === 'string' ? sObj.background : undefined,
      elements,
    };
  });

  // Surface unknown-token issues (informational; tokens don't quarantine).
  const strict = validateDeck(data, opts);
  for (const issue of strict.issues) {
    if (issue.message.includes('unknown')) issues.push(issue);
  }

  return {
    deck: {
      version: 1,
      meta,
      canvas: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
      slides,
    },
    issues,
    hasBrokenContent,
  };
}
