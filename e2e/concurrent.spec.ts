import { expect, test } from '@playwright/test';
import {
  clickElement,
  expectElement,
  findElement,
  getDeck,
  openEditor,
  stageGeom,
  toScreen,
} from './helpers';

/**
 * Round-2 regressions: concurrent deletions (agent op / another window)
 * colliding with in-progress gestures must never freeze the canvas, throw
 * uncaught errors, or crash play/presenter views.
 */
test.describe.configure({ mode: 'serial' });

const pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors.length = 0;
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await openEditor(page);
});

async function removeViaAgent(page: import('@playwright/test').Page, slideId: string, elementId: string) {
  const res = await page.request.post('/api/agent/ops', {
    data: { ops: [{ type: 'remove_element', slideId, elementId }] },
  });
  expect(res.ok()).toBe(true);
}

async function addTemp(page: import('@playwright/test').Page, id: string) {
  await page.request.post('/api/ops', {
    data: {
      ops: [
        {
          type: 'add_element',
          slideId: 'sl-one',
          element: { id, type: 'text', x: 500, y: 600, w: 300, h: 60, text: 'temp target' },
        },
      ],
    },
  });
  await expectElement(page, id, () => true, `${id} exists`);
}

test('R2-01: deleting the element being inline-edited does not freeze the canvas', async ({
  page,
}) => {
  await addTemp(page, 'el-tmp-edit');
  const el = findElement(await getDeck(page), 'el-tmp-edit');
  const geom = await stageGeom(page);
  const pt = toScreen(geom, el.x + el.w / 2, el.y + el.h / 2);
  await page.mouse.dblclick(pt.x, pt.y);
  await expect(page.getByTestId('inline-editor')).toBeVisible();

  await removeViaAgent(page, 'sl-one', 'el-tmp-edit');
  await expect(page.getByTestId('inline-editor')).not.toBeVisible();

  // Canvas must still respond: click another element and get a selection.
  const title = findElement(await getDeck(page), 'el-title');
  await clickElement(page, title);
  await expect(page.getByTestId('selection-box-el-title')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('R2-02: deleting an element mid-drag cancels the drag without errors', async ({ page }) => {
  await addTemp(page, 'el-tmp-drag');
  const el = findElement(await getDeck(page), 'el-tmp-drag');
  const geom = await stageGeom(page);
  const from = toScreen(geom, el.x + el.w / 2, el.y + el.h / 2);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 10, { steps: 3 });
  await removeViaAgent(page, 'sl-one', 'el-tmp-drag');
  // Keep dragging after the deletion, then drop.
  await page.mouse.move(from.x + 120, from.y + 40, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(400);

  expect(pageErrors).toEqual([]);
  await expect(page.getByTestId('toast-error')).toHaveCount(0);
  // Canvas still interactive.
  const title = findElement(await getDeck(page), 'el-title');
  await clickElement(page, title);
  await expect(page.getByTestId('selection-box-el-title')).toBeVisible();
});

test('R2-04: Escape cancels an in-progress resize without committing', async ({ page }) => {
  const before = findElement(await getDeck(page), 'el-box');
  await clickElement(page, before);
  await expect(page.getByTestId('resize-handle-se')).toBeVisible();

  const geom = await stageGeom(page);
  const from = toScreen(geom, before.x + before.w, before.y + before.h);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 80 * geom.scale, from.y + 60 * geom.scale, { steps: 4 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.waitForTimeout(400);

  const after = findElement(await getDeck(page), 'el-box');
  expect(after.w).toBe(before.w);
  expect(after.h).toBe(before.h);
});

test('R2-05: mousedown on another element while editing commits and starts the drag', async ({
  page,
}) => {
  const title = findElement(await getDeck(page), 'el-title');
  const geom = await stageGeom(page);
  const titlePt = toScreen(geom, title.x + title.w / 2, title.y + title.h / 2);
  await page.mouse.dblclick(titlePt.x, titlePt.y);
  await expect(page.getByTestId('inline-editor')).toBeVisible();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('한 제스처 커밋');

  // Without releasing into a separate click first, drag el-box directly.
  const box = findElement(await getDeck(page), 'el-box');
  const from = toScreen(geom, box.x + box.w / 2, box.y + box.h / 2);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 100 * geom.scale, from.y, { steps: 5 });
  await page.mouse.up();

  await expectElement(page, 'el-title', (el) => el.text === '한 제스처 커밋', 'edit committed');
  await expectElement(
    page,
    'el-box',
    (el) => Math.abs(el.x - (box.x + 100)) <= 6,
    'drag applied in the same gesture',
  );
  expect(pageErrors).toEqual([]);
});

test('R2-03: presenter and play views survive slide deletion at a stale index', async ({
  page,
  context,
}) => {
  // Add two disposable slides and navigate the presenter to the last one.
  await page.request.post('/api/ops', {
    data: {
      ops: [
        { type: 'add_slide', slide: { id: 'sl-tmp-a', elements: [] } },
        { type: 'add_slide', slide: { id: 'sl-tmp-b', elements: [] } },
      ],
    },
  });
  const presenter = await context.newPage();
  const presenterErrors: string[] = [];
  presenter.on('pageerror', (e) => presenterErrors.push(e.message));
  await presenter.goto('/?presenter=1');
  await expect(presenter.getByTestId('presenter-view')).toBeVisible();
  for (let i = 0; i < 8; i++) await presenter.keyboard.press('ArrowRight');
  const total = (await getDeck(page)).slides.length;
  await expect(presenter.getByTestId('presenter-counter')).toContainText(`${total} / ${total}`);

  // Delete the trailing slides from the editor side.
  await page.request.post('/api/ops', {
    data: {
      ops: [
        { type: 'remove_slide', slideId: 'sl-tmp-a' },
        { type: 'remove_slide', slideId: 'sl-tmp-b' },
      ],
    },
  });
  const remaining = (await getDeck(page)).slides.length;
  await expect(presenter.getByTestId('presenter-counter')).toContainText(
    `${remaining} / ${remaining}`,
  );
  await expect(presenter.getByTestId('presenter-notes')).toBeVisible();
  expect(presenterErrors).toEqual([]);
  await presenter.close();

  // Play mode: enter, jump to end, delete a slide behind its back.
  await page.request.post('/api/ops', {
    data: { ops: [{ type: 'add_slide', slide: { id: 'sl-tmp-c', elements: [] } }] },
  });
  await page.getByTestId('play-btn').click();
  await expect(page.getByTestId('play-mode')).toBeVisible();
  await page.keyboard.press('End');
  await page.request.post('/api/ops', {
    data: { ops: [{ type: 'remove_slide', slideId: 'sl-tmp-c' }] },
  });
  await page.waitForTimeout(500);
  await expect(page.getByTestId('play-mode')).toBeVisible();
  await expect(page.getByTestId('play-slide')).toBeVisible();
  expect(pageErrors).toEqual([]);
  await page.keyboard.press('Escape');
});

test('R2-06: play button is disabled when the deck has no slides', async ({ page }) => {
  const deck = await getDeck(page);
  // Temporarily empty the deck.
  await page.request.post('/api/ops', {
    data: { ops: deck.slides.map((s) => ({ type: 'remove_slide', slideId: s.id })) },
  });
  await expect(page.getByTestId('play-btn')).toBeDisabled();
  await expect(page.getByTestId('presenter-btn')).toBeDisabled();
  // Restore by undoing the removal (single human batch).
  await page.getByTestId('undo-btn').click();
  await expect
    .poll(async () => (await getDeck(page)).slides.length)
    .toBeGreaterThan(0);
});

test('R5-02: deleting a pinned element clears the ghost pin and unblocks agents', async ({
  page,
}) => {
  await addTemp(page, 'el-tmp-pin');
  const el = findElement(await getDeck(page), 'el-tmp-pin');
  await clickElement(page, el);
  await page.getByTestId('pin-btn').click();
  await expect(page.getByTestId('pin-indicator')).toBeVisible();

  // Delete the pinned element from the editor.
  await page.getByTestId('el-delete').click();
  await expect
    .poll(async () => {
      const d = await getDeck(page);
      return d.slides[0]!.elements.some((e) => e.id === 'el-tmp-pin');
    })
    .toBe(false);

  // Ghost pin must be pruned: indicator gone, agents can edit again.
  await expect(page.getByTestId('pin-indicator')).not.toBeVisible();
  const res = await page.request.post('/api/agent/ops', {
    data: {
      ops: [{ type: 'update_element', slideId: 'sl-one', elementId: 'el-title', patch: { y: 201 } }],
    },
  });
  expect(res.status()).toBe(200);
  await page.request.post('/api/ops', {
    data: {
      ops: [{ type: 'update_element', slideId: 'sl-one', elementId: 'el-title', patch: { y: 200 } }],
    },
  });
});
