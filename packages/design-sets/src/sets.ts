import { LAYOUTS } from './layouts.js';
import type { DesignSet, StyleEntry } from './types.js';

/**
 * Three design sets (R2). Color token NAMES are identical across sets so a
 * deck can switch themes (tokens + style dictionary) without touching
 * coordinates or layout (AC2). Fonts are system stacks only — exported
 * bundles must work fully offline.
 */

const SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', 'Songti SC', serif";
const MONO = "'SF Mono', ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace";

function styles(base: {
  headingColor: string;
  bodyColor: string;
  mutedColor: string;
  accent: string;
  headingWeight: number;
  displayWeight: number;
  tighten?: number;
}): Record<string, StyleEntry> {
  const t = base.tighten ?? 0;
  return {
    display: {
      fontFamily: 'heading',
      fontSize: 88,
      fontWeight: base.displayWeight,
      lineHeight: 1.05,
      color: base.headingColor,
      letterSpacing: t,
    },
    'heading-1': {
      fontFamily: 'heading',
      fontSize: 60,
      fontWeight: base.headingWeight,
      lineHeight: 1.1,
      color: base.headingColor,
      letterSpacing: t,
    },
    'heading-2': {
      fontFamily: 'heading',
      fontSize: 44,
      fontWeight: base.headingWeight,
      lineHeight: 1.15,
      color: base.headingColor,
      letterSpacing: t,
    },
    'heading-3': {
      fontFamily: 'heading',
      fontSize: 32,
      fontWeight: base.headingWeight,
      lineHeight: 1.2,
      color: base.headingColor,
    },
    'body-large': {
      fontFamily: 'body',
      fontSize: 28,
      fontWeight: 400,
      lineHeight: 1.45,
      color: base.bodyColor,
    },
    body: {
      fontFamily: 'body',
      fontSize: 22,
      fontWeight: 400,
      lineHeight: 1.5,
      color: base.bodyColor,
    },
    caption: {
      fontFamily: 'body',
      fontSize: 17,
      fontWeight: 400,
      lineHeight: 1.4,
      color: base.mutedColor,
    },
    label: {
      fontFamily: 'mono',
      fontSize: 16,
      fontWeight: 600,
      lineHeight: 1.3,
      color: base.accent,
      letterSpacing: 1.5,
    },
    quote: {
      fontFamily: 'heading',
      fontSize: 40,
      fontWeight: 500,
      lineHeight: 1.3,
      color: base.headingColor,
      italic: true,
    },
    code: {
      fontFamily: 'mono',
      fontSize: 18,
      fontWeight: 400,
      lineHeight: 1.5,
      color: base.bodyColor,
    },
  };
}

const minimalLight: DesignSet = {
  id: 'minimal-light',
  name: 'Minimal Light',
  description: 'Clean white canvas, quiet blue accent, generous whitespace.',
  background: 'background',
  tokens: {
    colors: {
      background: '#ffffff',
      surface: '#f4f4f5',
      'surface-alt': '#e8e8ec',
      'text-primary': '#18181b',
      'text-secondary': '#52525b',
      'text-muted': '#a1a1aa',
      accent: '#2563eb',
      'accent-contrast': '#ffffff',
      'accent-alt': '#7c3aed',
      border: '#e4e4e7',
      positive: '#16a34a',
      negative: '#dc2626',
    },
    fonts: { heading: SANS, body: SANS, mono: MONO },
    spacing: [4, 8, 16, 24, 40, 64, 96],
    radius: { sm: 6, md: 12, lg: 24 },
    shadow: {
      soft: '0 2px 12px rgba(24,24,27,0.06)',
      strong: '0 12px 40px rgba(24,24,27,0.14)',
    },
  },
  styles: styles({
    headingColor: 'text-primary',
    bodyColor: 'text-secondary',
    mutedColor: 'text-muted',
    accent: 'accent',
    headingWeight: 600,
    displayWeight: 700,
    tighten: -0.5,
  }),
  shapeDefaults: { fill: 'surface', radius: 12 },
  layouts: LAYOUTS,
  agentGuidelines: `## Minimal Light — agent guidelines

Tone: calm, editorial, lots of air. This set rewards restraint.

- Pick layouts by intent: \`title\` to open, \`section\` between chapters, \`content\` for prose, \`two-column\` for comparisons, \`image-caption\` for visuals, \`full-bleed-data\` for tables/charts (html-embed), \`quote\` for testimony.
- Use the style dictionary (\`display\`, \`heading-1\`..\`heading-3\`, \`body-large\`, \`body\`, \`caption\`, \`label\`, \`quote\`, \`code\`) — never hand-pick font sizes.
- Color via tokens only (\`token:accent\`, \`token:text-secondary\`, ...). Accent is for emphasis, one or two uses per slide at most.
- Keep at least 80px margins; do not fill the canvas edge to edge except with \`full-bleed-data\`.
- Images: prefer light, airy photography; add radius \`md\` (12) on floating images.
- Don't: dark backgrounds, more than 2 font sizes of body text on one slide, decorative shapes without meaning.`,
};

const darkTech: DesignSet = {
  id: 'dark-tech',
  name: 'Dark Tech',
  description: 'Deep graphite, cyan signal color, engineered mono accents.',
  background: 'background',
  tokens: {
    colors: {
      background: '#0d1117',
      surface: '#161b22',
      'surface-alt': '#1f2630',
      'text-primary': '#e6edf3',
      'text-secondary': '#9aa4b2',
      'text-muted': '#6b7683',
      accent: '#22d3ee',
      'accent-contrast': '#06252b',
      'accent-alt': '#a78bfa',
      border: '#2d333c',
      positive: '#3fb950',
      negative: '#f85149',
    },
    fonts: { heading: SANS, body: SANS, mono: MONO },
    spacing: [4, 8, 16, 24, 40, 64, 96],
    radius: { sm: 4, md: 8, lg: 16 },
    shadow: {
      soft: '0 2px 16px rgba(0,0,0,0.4)',
      strong: '0 16px 48px rgba(0,0,0,0.6)',
    },
  },
  styles: {
    ...styles({
      headingColor: 'text-primary',
      bodyColor: 'text-secondary',
      mutedColor: 'text-muted',
      accent: 'accent',
      headingWeight: 650,
      displayWeight: 750,
      tighten: -0.5,
    }),
    label: {
      fontFamily: 'mono',
      fontSize: 16,
      fontWeight: 600,
      lineHeight: 1.3,
      color: 'accent',
      letterSpacing: 2,
    },
  },
  shapeDefaults: { fill: 'surface', stroke: { color: 'border', width: 1 }, radius: 8 },
  layouts: LAYOUTS,
  agentGuidelines: `## Dark Tech — agent guidelines

Tone: precise, engineered, terminal-adjacent. Signal over decoration.

- Layout intent: \`title\` opens, \`section\` with mono \`label\` kickers, \`content\`/\`two-column\` for the middle, \`full-bleed-data\` for dashboards and tables (html-embed), \`quote\` sparingly.
- Cyan \`token:accent\` is the single signal color — use it for the one thing that matters per slide. \`token:accent-alt\` (violet) only for a secondary series in data.
- Use \`label\` (mono, letterspaced) for kickers, versions, metric names.
- Surfaces: panels with \`token:surface\` + 1px \`token:border\` stroke read as cards; prefer them over floating text on busy slides.
- Images: screenshots and diagrams over photography; keep radius small (8).
- Don't: pure white (#ffffff) text blocks, warm colors, rounded-corner excess, gradients.`,
};

const boldBusiness: DesignSet = {
  id: 'bold-business',
  name: 'Bold Business',
  description: 'Warm paper, ink navy, confident serif display, amber accent.',
  background: 'background',
  tokens: {
    colors: {
      background: '#faf6f0',
      surface: '#f1e9dd',
      'surface-alt': '#e7dccb',
      'text-primary': '#1f2937',
      'text-secondary': '#44403c',
      'text-muted': '#8a8178',
      accent: '#b45309',
      'accent-contrast': '#ffffff',
      'accent-alt': '#1e3a5f',
      border: '#ddd2c0',
      positive: '#15803d',
      negative: '#b91c1c',
    },
    fonts: { heading: SERIF, body: SANS, mono: MONO },
    spacing: [4, 8, 16, 24, 40, 64, 96],
    radius: { sm: 2, md: 4, lg: 8 },
    shadow: {
      soft: '0 2px 10px rgba(31,41,55,0.08)',
      strong: '0 10px 36px rgba(31,41,55,0.18)',
    },
  },
  styles: {
    ...styles({
      headingColor: 'text-primary',
      bodyColor: 'text-secondary',
      mutedColor: 'text-muted',
      accent: 'accent',
      headingWeight: 700,
      displayWeight: 700,
    }),
    quote: {
      fontFamily: 'heading',
      fontSize: 44,
      fontWeight: 500,
      lineHeight: 1.3,
      color: 'accent-alt',
      italic: true,
    },
  },
  shapeDefaults: { fill: 'surface', radius: 4 },
  layouts: LAYOUTS,
  agentGuidelines: `## Bold Business — agent guidelines

Tone: confident, boardroom-ready, print-inspired. Serif display carries authority.

- Layout intent: \`title\` and \`section\` lean on the serif \`display\`/\`heading-1\`; \`two-column\` for option comparisons; \`quote\` for customer/executive voice; \`full-bleed-data\` for financials (html-embed).
- \`token:accent\` (amber) marks decisions and calls to action; \`token:accent-alt\` (navy) for structure like rules, bars, and quote text.
- Keep corners nearly square (radius sm/md = 2/4) — this set should feel printed, not app-like.
- Numbers and KPIs: mono \`code\`/\`label\` styles on \`token:surface\` panels.
- Images: people and product photography with strong contrast; full-width bands work well.
- Don't: neon colors, playful rounded shapes, more than one accent-colored phrase per slide.`,
};

export const DESIGN_SETS: Record<string, DesignSet> = {
  'minimal-light': minimalLight,
  'dark-tech': darkTech,
  'bold-business': boldBusiness,
};

export const DESIGN_SET_IDS = Object.keys(DESIGN_SETS) as (keyof typeof DESIGN_SETS)[];
