import { expect, test } from '@playwright/test';
import {
  clickElement,
  dragCanvas,
  expectElement,
  findElement,
  getDeck,
  openEditor,
  stageGeom,
  toScreen,
} from './helpers';

/** Round-8 user requests: MCP status, slide multi-select, IME-safe Cmd+Z. */
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test('bottom bar shows live MCP connection state', async ({ page }) => {
  await expect(page.getByTestId('mcp-status')).toContainText('MCP not connected');
  const res = await page.request.post('/api/agent/heartbeat', {
    data: { id: 'e2e-agent', name: 'e2e test agent' },
  });
  expect(res.ok()).toBe(true);
  await expect(page.getByTestId('mcp-status')).toContainText('MCP connected (1)');
});

test('shift+click multi-selects slides; batch duplicate and delete work', async ({ page }) => {
  const base = (await getDeck(page)).slides.length;
  const [s1, s2] = (await getDeck(page)).slides;

  await page.getByTestId(`slide-thumb-${s1!.id}`).click();
  await page.getByTestId(`slide-thumb-${s2!.id}`).click({ modifiers: ['Shift'] });
  await expect(page.getByTestId('slides-multi-bar')).toContainText('2 slides selected');

  // Batch duplicate: two copies appended, and they become the selection.
  await page.getByTestId('slides-duplicate').click();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(base + 2);
  await expect(page.getByTestId('slides-multi-bar')).toContainText('2 slides selected');

  // Batch delete removes the two copies in one undoable step.
  await page.getByTestId('slides-delete').click();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(base);
  await page.getByTestId('undo-btn').click();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(base + 2);
  await page.getByTestId('redo-btn').click();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(base);
});

test('multi-selected slides pin as a slide range for agents', async ({ page }) => {
  const [s1, s2] = (await getDeck(page)).slides;
  await page.getByTestId(`slide-thumb-${s1!.id}`).click();
  await page.getByTestId(`slide-thumb-${s2!.id}`).click({ modifiers: ['Shift'] });
  await expect(page.getByTestId('pin-btn')).toContainText('Pin slides (2)');
  await page.getByTestId('pin-btn').click();
  await expect(page.getByTestId('pin-indicator')).toContainText('2 slides');

  const sel = await (await page.request.get('/api/selection')).json();
  expect(sel.pin.slideIds).toEqual([s1!.id, s2!.id]);
  await page.getByTestId('pin-clear').click();
});

test('Cmd+Z works with a Korean IME active (physical key based)', async ({ page }) => {
  await page.getByTestId('slide-thumb-sl-one').click();
  const before = findElement(await getDeck(page), 'el-note');
  await clickElement(page, before);
  await page.keyboard.press('ArrowRight');
  await expectElement(page, 'el-note', (el) => el.x === before.x + 1);
  await page.waitForTimeout(400); // let the nudge flush

  // Korean IME reports e.key as a jamo; only e.code stays 'KeyZ'.
  await page.evaluate(() => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ㅋ', code: 'KeyZ', metaKey: true, bubbles: true }),
    );
  });
  await expectElement(page, 'el-note', (el) => el.x === before.x, 'IME Cmd+Z undoes the nudge');
});

test('full-bleed background: drag marquees, click selects, Escape deselects', async ({ page }) => {
  // Self-contained fixture slide: a canvas-covering background + two texts.
  const res = await page.request.post('/api/ops', {
    data: {
      ops: [
        {
          type: 'add_slide',
          slide: {
            id: 'sl-bgtest',
            elements: [
              { id: 'el-bg-full', type: 'shape', x: 0, y: 0, w: 1280, h: 720, shape: 'rect', fill: '#20242c' },
              { id: 'el-bg-a', type: 'text', x: 200, y: 200, w: 300, h: 60, text: 'a', style: { token: 'body' } },
              { id: 'el-bg-b', type: 'text', x: 200, y: 320, w: 300, h: 60, text: 'b', style: { token: 'body' } },
            ],
          },
        },
      ],
      label: 'bg fixture',
    },
  });
  expect(res.ok()).toBe(true);
  await page.getByTestId('slide-thumb-sl-bgtest').click();

  // Drag starting on the unselected background: marquee, background unmoved.
  await dragCanvas(page, { x: 950, y: 620 }, { x: 700, y: 420 });
  await expectElement(page, 'el-bg-full', (el) => el.x === 0 && el.y === 0);

  // Marquee fully around the two texts selects only them (containment).
  await dragCanvas(page, { x: 150, y: 150 }, { x: 560, y: 430 });
  await expect(page.getByTestId('selection-box-el-bg-a')).toBeVisible();
  await expect(page.getByTestId('selection-box-el-bg-b')).toBeVisible();
  await expect(page.getByTestId('selection-box-el-bg-full')).not.toBeVisible();

  // Escape clears the selection (only way out on a fully covered slide).
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('selection-box-el-bg-a')).not.toBeVisible();

  // Plain click on the background selects it; a further drag then moves it.
  const geom = await stageGeom(page);
  const pt = toScreen(geom, 950, 620);
  await page.mouse.click(pt.x, pt.y);
  await expect(page.getByTestId('selection-box-el-bg-full')).toBeVisible();
  // Screen→canvas conversion can be off by a px; assert the move, not the px.
  await dragCanvas(page, { x: 950, y: 620 }, { x: 900, y: 570 });
  await expectElement(
    page,
    'el-bg-full',
    (el) => Math.abs(el.x - -50) <= 2 && Math.abs(el.y - -50) <= 2,
  );

  // Cleanup: remove the fixture slide so later specs see the base deck.
  const cleanup = await page.request.post('/api/ops', {
    data: { ops: [{ type: 'remove_slide', slideId: 'sl-bgtest' }], label: 'bg fixture cleanup' },
  });
  expect(cleanup.ok()).toBe(true);
});

test('dropping a drag never flashes the element back to its origin', async ({ page }) => {
  await page.getByTestId('slide-thumb-sl-one').click();
  const before = findElement(await getDeck(page), 'el-note');
  const geom = await stageGeom(page);
  const a = toScreen(geom, before.x + before.w / 2, before.y + before.h / 2);
  const b = toScreen(geom, before.x + before.w / 2 + 200, before.y + before.h / 2 + 60);

  const originLeft = await page.evaluate((id) => {
    const node = document.querySelector(`[data-testid="slide-render"] [data-el-id="${id}"]`);
    return node!.getBoundingClientRect().left;
  }, 'el-note');

  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 5 });
  await page.mouse.move(b.x, b.y, { steps: 5 });

  // Sample the rendered position every frame across the drop + server
  // round trip; kick off sampling BEFORE mouseup so frame 0 is covered.
  const samples = page.evaluate(async ({ id, ms }) => {
    const lefts: number[] = [];
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      const node = document.querySelector(`[data-testid="slide-render"] [data-el-id="${id}"]`);
      if (node) lefts.push(node.getBoundingClientRect().left);
      await new Promise(requestAnimationFrame);
    }
    return lefts;
  }, { id: 'el-note', ms: 900 });
  await page.mouse.up();
  const lefts = await samples;

  // It moved +200 canvas px; no frame may fall back near the origin.
  expect(lefts.length).toBeGreaterThan(10);
  const minLeft = Math.min(...lefts);
  expect(minLeft).toBeGreaterThan(originLeft + 100 * geom.scale);
  await expectElement(page, 'el-note', (el) => el.x > before.x + 150);

  // Restore for later specs.
  const undo = await page.request.post('/api/undo');
  expect(undo.ok()).toBe(true);
});

test('copy scope: slide copy/paste when no element selected, element copy wins otherwise', async ({
  page,
}) => {
  const syntheticPaste = () =>
    page.evaluate(() => {
      document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true }));
    });

  // Slide scope: click a thumbnail (clears element selection), Cmd+C, paste.
  const base = await getDeck(page);
  const first = base.slides[0]!;
  await page.getByTestId(`slide-thumb-${first.id}`).click();
  await page.keyboard.press('ControlOrMeta+c');
  await expect(page.getByTestId('toast-info')).toContainText('슬라이드 1장을 복사했어요');
  await syntheticPaste();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(base.slides.length + 1);
  const afterSlidePaste = await getDeck(page);
  const pastedSlide = afterSlidePaste.slides[1]!; // inserted right after current
  expect(pastedSlide.id).not.toBe(first.id);
  expect(pastedSlide.elements.length).toBe(first.elements.length);

  // Element scope: with an element selected, Cmd+C then paste adds an
  // element to the current slide — not another slide.
  await page.getByTestId(`slide-thumb-${first.id}`).click();
  const note = findElement(await getDeck(page), 'el-note');
  await clickElement(page, note);
  await page.keyboard.press('ControlOrMeta+c');
  const beforeElPaste = await getDeck(page);
  await syntheticPaste();
  await expect
    .poll(async () => (await getDeck(page)).slides[0]!.elements.length)
    .toBe(beforeElPaste.slides[0]!.elements.length + 1);
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(
    beforeElPaste.slides.length,
  );

  // Cleanup: drop the pasted slide and the pasted element copy.
  const finalDeck = await getDeck(page);
  const pastedEl = finalDeck.slides[0]!.elements[finalDeck.slides[0]!.elements.length - 1]!;
  const cleanup = await page.request.post('/api/ops', {
    data: {
      ops: [
        { type: 'remove_slide', slideId: pastedSlide.id },
        { type: 'remove_element', slideId: first.id, elementId: pastedEl.id },
      ],
      label: 'copy-scope cleanup',
    },
  });
  expect(cleanup.ok()).toBe(true);
});
