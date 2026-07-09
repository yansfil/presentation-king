import { createServer, type Server } from 'node:http';
import { mkdtempSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { chromium, type Browser } from 'playwright';
import { runInit } from '../../src/init.js';
import { exportBundle, exportPdf } from '../../src/export.js';
import { DeckStore } from '@presentation-king/server';
import type { Deck } from '@presentation-king/schema';

/** V6 — R9/R10/AC9/AC10: asset pipeline + self-contained bundle + PDF. */

const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

let deckDir: string;
let browser: Browser;
let imageServer: Server;
let imageUrl: string;

beforeAll(async () => {
  deckDir = path.join(mkdtempSync(path.join(os.tmpdir(), 'pk-export-')), 'my-deck');
  await runInit({ dir: deckDir, set: 'dark-tech', title: 'Export test', nonInteractive: true });

  imageServer = createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'image/png' });
    res.end(PNG_1PX);
  });
  await new Promise<void>((resolve) => imageServer.listen(0, '127.0.0.1', resolve));
  const address = imageServer.address();
  imageUrl = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}/pic.png`;

  browser = await chromium.launch({ headless: true });
}, 60_000);

afterAll(async () => {
  await browser?.close();
  imageServer?.close();
});

describe('init sample deck (R8, AC2 token-only rule)', () => {
  test('generated deck uses only token references for colors', () => {
    const deck = JSON.parse(readFileSync(path.join(deckDir, 'deck.json'), 'utf8')) as Deck;
    expect(deck.meta.designSet).toBe('dark-tech');
    expect(deck.slides.length).toBeGreaterThanOrEqual(3);
    for (const slide of deck.slides) {
      expect(slide.background === undefined || slide.background.startsWith('token:')).toBe(true);
      for (const el of slide.elements) {
        if (el.type === 'text' && el.style?.color) {
          expect(el.style.color.startsWith('token:')).toBe(true);
        }
        if (el.type === 'shape') {
          if (el.fill) expect(el.fill.startsWith('token:')).toBe(true);
          if (el.stroke) expect(el.stroke.color.startsWith('token:')).toBe(true);
        }
      }
    }
    expect(existsSync(path.join(deckDir, 'guide.md'))).toBe(true);
    expect(existsSync(path.join(deckDir, 'assets'))).toBe(true);
  });
});

describe('asset localization (R9/AC9)', () => {
  test('external image URL in ops is downloaded into assets/ and rewritten relative', async () => {
    const store = await DeckStore.open(deckDir);
    const deck = store.deck;
    const slideId = deck.slides[0]!.id;
    await store.applyHuman(
      store.parseOps([
        {
          type: 'add_element',
          slideId,
          element: {
            id: 'el-ext-img',
            type: 'image',
            x: 900,
            y: 500,
            w: 200,
            h: 150,
            src: imageUrl,
          },
        },
      ]),
      'Insert external image',
    );

    const onDisk = JSON.parse(readFileSync(path.join(deckDir, 'deck.json'), 'utf8')) as Deck;
    const el = onDisk.slides[0]!.elements.find((e) => e.id === 'el-ext-img')!;
    expect(el.type).toBe('image');
    const src = (el as { src: string }).src;
    expect(src.startsWith('assets/')).toBe(true);
    expect(existsSync(path.join(deckDir, src))).toBe(true);
    const files = readdirSync(path.join(deckDir, 'assets'));
    expect(files.length).toBeGreaterThan(0);
  });
});

describe('static bundle (R10/AC10)', () => {
  test('bundle renders offline with zero external network requests', async () => {
    const outDir = path.join(deckDir, 'export');
    const { indexPath } = await exportBundle(deckDir, outDir);
    expect(existsSync(indexPath)).toBe(true);
    // Localized asset was copied into the bundle.
    expect(readdirSync(path.join(outDir, 'assets')).length).toBeGreaterThan(0);

    const page = await browser.newPage();
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      if (!req.url().startsWith('file://')) externalRequests.push(req.url());
    });
    await page.goto(pathToFileURL(indexPath).href, { waitUntil: 'networkidle' });

    const deck = JSON.parse(readFileSync(path.join(deckDir, 'deck.json'), 'utf8')) as Deck;
    expect(await page.locator('.pk-frame').count()).toBe(deck.slides.length);
    // First slide visible with real content.
    await page.waitForSelector('.pk-frame.active .pk-el');
    // Keyboard navigation works in the bundle viewer.
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => location.hash === '#2');

    expect(externalRequests).toEqual([]);
    await page.close();
  }, 60_000);
});

describe('PDF export (R10/AC10)', () => {
  test('PDF page count equals slide count', async () => {
    const outFile = path.join(deckDir, 'export', 'deck.pdf');
    const { pdfPath, slideCount } = await exportPdf(deckDir, outFile);
    const pdf = await PDFDocument.load(readFileSync(pdfPath));
    expect(pdf.getPageCount()).toBe(slideCount);
    const deck = JSON.parse(readFileSync(path.join(deckDir, 'deck.json'), 'utf8')) as Deck;
    expect(slideCount).toBe(deck.slides.length);
  }, 120_000);
});

describe('sample deck visual sanity (R6: no overflowing text out of the box)', () => {
  test('init sample decks have zero text overflow in every design set', async () => {
    const { buildSampleDeck } = await import('../../src/sample-deck.js');
    const { renderPrintDocument } = await import('@presentation-king/renderer');
    for (const setId of ['minimal-light', 'dark-tech', 'bold-business']) {
      const deck = buildSampleDeck(setId, 'Overflow check');
      const html = renderPrintDocument(deck as never, { assetBase: './' });
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      try {
        await page.setContent(html, { waitUntil: 'networkidle' });
        const overflows = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('.pk-text')]
            .filter(
              (n) =>
                n.scrollHeight > n.clientHeight + 2 || n.scrollWidth > n.clientWidth + 2,
            )
            .map((n) => `${n.dataset.elId}: ${n.innerText.slice(0, 30)}`),
        );
        expect(overflows, `design set ${setId}`).toEqual([]);
      } finally {
        await page.close();
      }
    }
  }, 60_000);
});
