import type { LayoutTemplate } from './types.js';

/**
 * Layout templates are an independent layer (R2): every design set bundles
 * the same slot geometry; themes restyle it without moving anything.
 */
export const LAYOUTS: Record<string, LayoutTemplate> = {
  title: {
    id: 'title',
    name: 'Title',
    description: 'Opening slide: big title, subtitle, presenter line.',
    slots: [
      // display is 88px / 1.05 line-height — two lines need ~190px.
      { name: 'title', type: 'text', x: 120, y: 220, w: 1040, h: 200, styleToken: 'display' },
      { name: 'subtitle', type: 'text', x: 120, y: 440, w: 1040, h: 80, styleToken: 'body-large' },
      { name: 'byline', type: 'text', x: 120, y: 600, w: 1040, h: 40, styleToken: 'caption' },
    ],
  },
  section: {
    id: 'section',
    name: 'Section divider',
    description: 'Chapter break: section number and heading.',
    slots: [
      { name: 'kicker', type: 'text', x: 120, y: 260, w: 1040, h: 40, styleToken: 'label' },
      { name: 'heading', type: 'text', x: 120, y: 320, w: 1040, h: 120, styleToken: 'heading-1' },
    ],
  },
  content: {
    id: 'content',
    name: 'Content',
    description: 'Default slide: heading plus body content area.',
    slots: [
      { name: 'heading', type: 'text', x: 80, y: 60, w: 1120, h: 80, styleToken: 'heading-2' },
      { name: 'body', type: 'any', x: 80, y: 180, w: 1120, h: 460, styleToken: 'body' },
    ],
  },
  'two-column': {
    id: 'two-column',
    name: 'Two-column comparison',
    description: 'Heading with two side-by-side content columns.',
    slots: [
      { name: 'heading', type: 'text', x: 80, y: 60, w: 1120, h: 80, styleToken: 'heading-2' },
      { name: 'left', type: 'any', x: 80, y: 180, w: 540, h: 460, styleToken: 'body' },
      { name: 'right', type: 'any', x: 660, y: 180, w: 540, h: 460, styleToken: 'body' },
    ],
  },
  'image-caption': {
    id: 'image-caption',
    name: 'Image with caption',
    description: 'Large image area with a caption strip below.',
    slots: [
      { name: 'image', type: 'image', x: 160, y: 80, w: 960, h: 480 },
      { name: 'caption', type: 'text', x: 160, y: 580, w: 960, h: 60, styleToken: 'caption' },
    ],
  },
  'full-bleed-data': {
    id: 'full-bleed-data',
    name: 'Full-bleed data',
    description: 'Edge-to-edge area for tables/charts via html-embed.',
    slots: [
      { name: 'heading', type: 'text', x: 80, y: 40, w: 1120, h: 60, styleToken: 'heading-3' },
      { name: 'data', type: 'any', x: 40, y: 120, w: 1200, h: 560 },
    ],
  },
  quote: {
    id: 'quote',
    name: 'Quote',
    description: 'Large pull-quote with attribution.',
    slots: [
      { name: 'quote', type: 'text', x: 160, y: 220, w: 960, h: 200, styleToken: 'quote' },
      { name: 'attribution', type: 'text', x: 160, y: 460, w: 960, h: 40, styleToken: 'caption' },
    ],
  },
};
