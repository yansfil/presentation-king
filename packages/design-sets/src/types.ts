/**
 * A design set has four layers (PRD R2):
 *   1. tokens — semantic colors, font stacks, spacing, radius, shadows
 *   2. styles — element style dictionary (style token → resolved text style)
 *   3. layouts — layout templates (slot geometry; schema-independent layer)
 *   4. agentGuidelines — usage instructions for agents
 *
 * Fonts are system stacks only: exported bundles must make zero external
 * network requests (R10/AC10), so webfonts are deliberately not used.
 */

export interface DesignTokens {
  colors: Record<string, string>;
  fonts: { heading: string; body: string; mono: string };
  spacing: number[];
  radius: { sm: number; md: number; lg: number };
  shadow: { soft: string; strong: string };
}

export interface StyleEntry {
  fontFamily: 'heading' | 'body' | 'mono';
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  /** Color token name (no "token:" prefix). */
  color: string;
  align?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  italic?: boolean;
}

export interface LayoutSlot {
  name: string;
  type: 'text' | 'image' | 'any';
  x: number;
  y: number;
  w: number;
  h: number;
  /** Suggested style token for text slots. */
  styleToken?: string;
}

export interface LayoutTemplate {
  id: string;
  name: string;
  description: string;
  slots: LayoutSlot[];
}

export interface ShapeDefaults {
  fill: string;
  stroke?: { color: string; width: number };
  radius: number;
}

export interface DesignSet {
  id: string;
  name: string;
  description: string;
  tokens: DesignTokens;
  styles: Record<string, StyleEntry>;
  shapeDefaults: ShapeDefaults;
  layouts: Record<string, LayoutTemplate>;
  agentGuidelines: string;
  /** Slide background color token. */
  background: string;
}
