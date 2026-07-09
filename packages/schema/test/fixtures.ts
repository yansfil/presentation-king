import type { Deck } from '@presentation-king/schema';

export function validDeck(): Deck {
  return {
    version: 1,
    meta: { title: 'Fixture deck', designSet: 'minimal-light' },
    canvas: { width: 1280, height: 720 },
    slides: [
      {
        id: 'sl-one',
        name: 'Title',
        notes: 'Say hello',
        layout: 'title',
        elements: [
          {
            id: 'el-title',
            type: 'text',
            x: 120,
            y: 200,
            w: 1040,
            h: 120,
            text: 'Hello',
            style: { token: 'heading-1', color: 'token:text-primary' },
          },
          {
            id: 'el-box',
            type: 'shape',
            x: 100,
            y: 400,
            w: 300,
            h: 160,
            shape: 'rect',
            fill: 'token:surface',
            radius: 12,
          },
        ],
      },
      {
        id: 'sl-two',
        elements: [
          {
            id: 'el-img',
            type: 'image',
            x: 640,
            y: 100,
            w: 480,
            h: 360,
            src: 'assets/photo.png',
            fit: 'cover',
          },
          {
            id: 'el-embed',
            type: 'html-embed',
            x: 60,
            y: 100,
            w: 500,
            h: 400,
            html: '<table><tr><td>1</td></tr></table>',
          },
        ],
      },
    ],
  };
}

export const KNOWN_COLOR_TOKENS = ['text-primary', 'surface', 'accent', 'background'];
export const KNOWN_STYLE_TOKENS = ['heading-1', 'heading-2', 'body', 'caption'];
