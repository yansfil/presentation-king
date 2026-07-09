import { CANVAS_HEIGHT, CANVAS_WIDTH, type EditorDeck } from '@presentation-king/schema';
import { renderPrintDocument } from '@presentation-king/renderer';

/**
 * Slide screenshots via headless Chromium over the shared renderer
 * (single-renderer principle: same markup as editor/export/PDF).
 * The browser is launched lazily and kept warm.
 */

type Browser = import('playwright').Browser;

let browserPromise: Promise<Browser> | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = import('playwright').then(({ chromium }) =>
      chromium.launch({ headless: true }),
    );
  }
  return browserPromise;
}

export async function screenshotSlide(
  deck: EditorDeck,
  slideId: string,
  assetBase: string,
): Promise<Buffer> {
  const slide = deck.slides.find((s) => s.id === slideId);
  if (!slide) throw new Error(`slide "${slideId}" not found`);
  const single: EditorDeck = { ...deck, slides: [slide] };
  const html = renderPrintDocument(single, { assetBase });
  const browser = await getBrowser();
  const page = await browser.newPage({
    viewport: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
  });
  try {
    await page.setContent(html, { waitUntil: 'networkidle' });
    return await page.screenshot({
      type: 'png',
      clip: { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    });
  } finally {
    await page.close();
  }
}

export async function closeScreenshotBrowser(): Promise<void> {
  if (browserPromise) {
    const browser = await browserPromise;
    await browser.close();
    browserPromise = null;
  }
}
