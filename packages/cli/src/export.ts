import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseDeckLenient } from '@presentation-king/schema';
import { validationContext } from '@presentation-king/design-sets';
import { renderExportDocument, renderPrintDocument } from '@presentation-king/renderer';

/**
 * Export (R10/AC10) on the shared renderer:
 *  - bundle: self-contained static folder (index.html + assets/), zero
 *    external network requests
 *  - pdf: Chromium print of the same markup, one page per slide
 */

async function loadDeck(deckDir: string) {
  const raw = await fs.readFile(path.join(deckDir, 'deck.json'), 'utf8');
  const data = JSON.parse(raw) as { meta?: { theme?: string; designSet?: string } };
  const setId = data.meta?.theme ?? data.meta?.designSet ?? 'minimal-light';
  const { deck, issues } = parseDeckLenient(data, validationContext(setId));
  return { deck, issues };
}

async function copyAssets(deckDir: string, outDir: string): Promise<void> {
  const assetsDir = path.join(deckDir, 'assets');
  try {
    await fs.cp(assetsDir, path.join(outDir, 'assets'), { recursive: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }
}

export async function exportBundle(deckDir: string, outDir: string): Promise<{ indexPath: string }> {
  const { deck } = await loadDeck(deckDir);
  await fs.mkdir(outDir, { recursive: true });
  await copyAssets(deckDir, outDir);
  const html = renderExportDocument(deck, { assetBase: './' });
  const indexPath = path.join(outDir, 'index.html');
  await fs.writeFile(indexPath, html, 'utf8');
  return { indexPath };
}

export async function exportPdf(deckDir: string, outFile: string): Promise<{ pdfPath: string; slideCount: number }> {
  const { deck } = await loadDeck(deckDir);
  // Print from inside the deck folder so relative asset paths resolve.
  const printPath = path.join(deckDir, '.pk', 'print.html');
  await fs.mkdir(path.dirname(printPath), { recursive: true });
  await fs.writeFile(printPath, renderPrintDocument(deck, { assetBase: '../' }), 'utf8');

  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(pathToFileURL(printPath).href, { waitUntil: 'networkidle' });
    await fs.mkdir(path.dirname(path.resolve(outFile)), { recursive: true });
    await page.pdf({
      path: outFile,
      width: '1280px',
      height: '720px',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
  } finally {
    await browser.close();
    await fs.unlink(printPath).catch(() => undefined);
  }
  return { pdfPath: path.resolve(outFile), slideCount: deck.slides.length };
}
