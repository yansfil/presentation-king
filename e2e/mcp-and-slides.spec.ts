import { expect, test } from '@playwright/test';
import { clickElement, expectElement, findElement, getDeck, openEditor } from './helpers';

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
