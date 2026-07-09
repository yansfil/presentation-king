import { isTokenRef, tokenName, type TextStyle } from '@presentation-king/schema';
import { DESIGN_SETS } from './sets.js';
import type { DesignSet, StyleEntry } from './types.js';

export function getDesignSet(id: string): DesignSet | null {
  return DESIGN_SETS[id] ?? null;
}

export function listDesignSets(): DesignSet[] {
  return Object.values(DESIGN_SETS);
}

/** The active theme of a deck: meta.theme falls back to meta.designSet. */
export function activeThemeId(meta: { designSet: string; theme?: string }): string {
  return meta.theme ?? meta.designSet;
}

/** Resolve a ColorValue ("token:accent" or "#hex") against a design set. */
export function resolveColor(set: DesignSet, value: string | undefined): string | undefined {
  if (!value) return undefined;
  if (!isTokenRef(value)) return value;
  const name = tokenName(value)!;
  return set.tokens.colors[name] ?? '#ff00ff';
}

export interface ResolvedTextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing?: number;
  italic?: boolean;
}

const FALLBACK_STYLE: StyleEntry = {
  fontFamily: 'body',
  fontSize: 22,
  fontWeight: 400,
  lineHeight: 1.5,
  color: 'text-primary',
};

/**
 * Resolve a text element's style: style dictionary token first, then
 * per-property overrides from the element (token refs or raw values).
 */
export function resolveTextStyle(set: DesignSet, style: TextStyle | undefined): ResolvedTextStyle {
  const entry = (style?.token ? set.styles[style.token] : undefined) ?? set.styles.body ?? FALLBACK_STYLE;
  const color = style?.color
    ? (resolveColor(set, style.color) ?? set.tokens.colors[entry.color] ?? '#000000')
    : (set.tokens.colors[entry.color] ?? '#000000');
  return {
    fontFamily: set.tokens.fonts[entry.fontFamily],
    fontSize: style?.fontSize ?? entry.fontSize,
    fontWeight: style?.fontWeight ?? entry.fontWeight,
    lineHeight: style?.lineHeight ?? entry.lineHeight,
    color,
    align: style?.align ?? entry.align ?? 'left',
    letterSpacing: entry.letterSpacing,
    italic: style?.italic ?? entry.italic,
  };
}

/** Token context for schema validation (unknown-token detection). */
export function validationContext(setId: string): {
  colorTokens: string[];
  styleTokens: string[];
  layouts: string[];
  themes: string[];
} {
  const set = getDesignSet(setId) ?? listDesignSets()[0]!;
  return {
    colorTokens: Object.keys(set.tokens.colors),
    styleTokens: Object.keys(set.styles),
    layouts: Object.keys(set.layouts),
    themes: Object.keys(DESIGN_SETS),
  };
}
