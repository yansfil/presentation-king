import { expect, type Page } from '@playwright/test';

export interface ApiElement {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  style?: Record<string, unknown>;
  fill?: string;
  [k: string]: unknown;
}

export interface ApiDeck {
  meta: { title: string; designSet: string; theme?: string };
  slides: { id: string; notes?: string; elements: ApiElement[] }[];
}

export async function getDeck(page: Page): Promise<ApiDeck> {
  const res = await page.request.get('/api/deck');
  const body = (await res.json()) as { deck: ApiDeck };
  return body.deck;
}

export function findElement(deck: ApiDeck, id: string): ApiElement {
  for (const slide of deck.slides) {
    const el = slide.elements.find((e) => e.id === id);
    if (el) return el;
  }
  throw new Error(`element ${id} not found`);
}

export interface StageGeom {
  left: number;
  top: number;
  scale: number;
}

export async function stageGeom(page: Page): Promise<StageGeom> {
  const box = await page.getByTestId('canvas-stage').boundingBox();
  if (!box) throw new Error('stage not visible');
  return { left: box.x, top: box.y, scale: box.width / 1280 };
}

/** Screen coordinates of a canvas-space point. */
export function toScreen(geom: StageGeom, x: number, y: number): { x: number; y: number } {
  return { x: geom.left + x * geom.scale, y: geom.top + y * geom.scale };
}

export async function clickElement(page: Page, el: ApiElement, opts?: { shift?: boolean }) {
  const geom = await stageGeom(page);
  const pt = toScreen(geom, el.x + el.w / 2, el.y + el.h / 2);
  if (opts?.shift) await page.keyboard.down('Shift');
  await page.mouse.click(pt.x, pt.y);
  if (opts?.shift) await page.keyboard.up('Shift');
}

export async function dragCanvas(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const geom = await stageGeom(page);
  const a = toScreen(geom, from.x, from.y);
  const b = toScreen(geom, to.x, to.y);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 5 });
  await page.mouse.move(b.x, b.y, { steps: 5 });
  await page.mouse.up();
}

export async function expectElement(
  page: Page,
  id: string,
  predicate: (el: ApiElement) => boolean,
  message?: string,
) {
  let last: ApiElement | null = null;
  await expect
    .poll(
      async () => {
        const deck = await getDeck(page);
        try {
          last = findElement(deck, id);
          return predicate(last);
        } catch {
          return false;
        }
      },
      {
        timeout: 5_000,
        message: `${message ?? `element ${id} predicate`} — last: ${JSON.stringify(last)}`,
      },
    )
    .toBe(true);
}

export async function agentOps(page: Page, ops: unknown[], label?: string) {
  const res = await page.request.post('/api/agent/ops', { data: { ops, label } });
  expect(res.ok()).toBe(true);
  return res.json();
}

export async function openEditor(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('deck-title')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('canvas-stage')).toBeVisible();
}
