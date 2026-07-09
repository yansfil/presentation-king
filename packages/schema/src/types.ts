export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const DECK_VERSION = 1;

/**
 * A color value is either a design-token reference ("token:accent") or a raw
 * hex escape hatch ("#rrggbb" / "#rrggbbaa").
 */
export type ColorValue = string;

export interface TextStyle {
  /** Element style dictionary key from the design set, e.g. "heading-1". */
  token?: string;
  color?: ColorValue;
  fontSize?: number;
  fontWeight?: number;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  italic?: boolean;
}

export interface ElementBase {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  name?: string;
}

export interface TextElement extends ElementBase {
  type: 'text';
  text: string;
  style?: TextStyle;
}

export interface ImageElement extends ElementBase {
  type: 'image';
  /** Relative path inside the deck folder, e.g. "assets/photo.png". */
  src: string;
  fit?: 'cover' | 'contain' | 'fill';
  radius?: number;
  alt?: string;
}

export interface ShapeStroke {
  color: ColorValue;
  width: number;
}

export interface ShapeElement extends ElementBase {
  type: 'shape';
  shape: 'rect' | 'ellipse' | 'line';
  fill?: ColorValue;
  stroke?: ShapeStroke;
  radius?: number;
}

export interface HtmlEmbedElement extends ElementBase {
  type: 'html-embed';
  html: string;
}

export type DeckElement = TextElement | ImageElement | ShapeElement | HtmlEmbedElement;

export type ElementType = DeckElement['type'];

/**
 * Placeholder kept in editor state for elements that failed schema
 * validation (e.g. after a direct file edit by an agent). Never part of a
 * valid deck.json on disk — produced only by `parseDeckLenient`.
 */
export interface BrokenElement {
  type: '__broken__';
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  errors: string[];
  raw: unknown;
}

export type EditorElement = DeckElement | BrokenElement;

export interface Slide {
  id: string;
  name?: string;
  /** Presenter notes. */
  notes?: string;
  /** Layout template id — independent layer, bundled with the design set. */
  layout?: string;
  background?: ColorValue;
  elements: DeckElement[];
}

export interface DeckMeta {
  title: string;
  /** Design set chosen at init. */
  designSet: string;
  /** Active theme (tokens + style dictionary). Defaults to designSet. */
  theme?: string;
}

export interface Deck {
  version: number;
  meta: DeckMeta;
  canvas: { width: number; height: number };
  slides: Slide[];
}

/** Slide with possibly-broken elements, as loaded leniently by the editor. */
export interface EditorSlide extends Omit<Slide, 'elements'> {
  elements: EditorElement[];
}

export interface EditorDeck extends Omit<Deck, 'slides'> {
  slides: EditorSlide[];
}

export function isBrokenElement(el: EditorElement): el is BrokenElement {
  return el.type === '__broken__';
}

export function isTokenRef(value: string): boolean {
  return value.startsWith('token:');
}

export function tokenName(value: string): string | null {
  return isTokenRef(value) ? value.slice('token:'.length) : null;
}
