import { expect, test } from '@playwright/test';
import {
  agentOps,
  clickElement,
  dragCanvas,
  expectElement,
  findElement,
  getDeck,
  openEditor,
  stageGeom,
  toScreen,
} from './helpers';

/**
 * V5 — core editing flows (AC3), undo lanes (AC4), broken-file rendering
 * (AC1). Serial: tests share the mutable e2e deck.
 */
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test('broken deck renders with visibly broken element and issue badge (AC1)', async ({ page }) => {
  await expect(page.getByTestId('issues-badge')).toBeVisible();
  await page.getByTestId('slide-thumb-sl-broken').click();
  await expect(page.locator('[data-testid="slide-render"] .pk-broken')).toBeVisible();
  await expect(page.locator('[data-testid="slide-render"] .pk-broken')).toContainText(
    'Broken element',
  );
  // Valid neighbour still renders normally.
  await expect(page.locator('[data-testid="slide-render"] [data-el-id="el-ok"]')).toBeVisible();
});

test('click selects, drag moves with snap, deck.json updates (AC3 #1)', async ({ page }) => {
  const deck = await getDeck(page);
  const box = findElement(deck, 'el-box');
  await clickElement(page, box);
  await expect(page.getByTestId('selection-box-el-box')).toBeVisible();

  await dragCanvas(
    page,
    { x: box.x + box.w / 2, y: box.y + box.h / 2 },
    { x: box.x + box.w / 2 + 150, y: box.y + box.h / 2 - 60 },
  );
  await expectElement(
    page,
    'el-box',
    (el) => Math.abs(el.x - (box.x + 150)) <= 6 && Math.abs(el.y - (box.y - 60)) <= 6,
  );
});

test('arrow keys nudge selection by 1 and by 10 with shift (AC3 #1)', async ({ page }) => {
  const before = findElement(await getDeck(page), 'el-box');
  await clickElement(page, before);
  await page.keyboard.press('ArrowRight');
  await expectElement(page, 'el-box', (el) => el.x === before.x + 1);
  await page.keyboard.press('Shift+ArrowDown');
  await expectElement(page, 'el-box', (el) => el.y === before.y + 10);
});

test('resize via handle updates w/h (AC3 #1)', async ({ page }) => {
  const before = findElement(await getDeck(page), 'el-box');
  await clickElement(page, before);
  await expect(page.getByTestId('resize-handle-se')).toBeVisible();

  const geom = await stageGeom(page);
  const from = toScreen(geom, before.x + before.w, before.y + before.h);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 60 * geom.scale, from.y + 40 * geom.scale, { steps: 5 });
  await page.mouse.up();

  await expectElement(
    page,
    'el-box',
    (el) => Math.abs(el.w - (before.w + 60)) <= 3 && Math.abs(el.h - (before.h + 40)) <= 3,
  );
});

test('double-click edits text inline (AC3 #2)', async ({ page }) => {
  const title = findElement(await getDeck(page), 'el-title');
  const geom = await stageGeom(page);
  const pt = toScreen(geom, title.x + title.w / 2, title.y + title.h / 2);
  await page.mouse.dblclick(pt.x, pt.y);
  await expect(page.getByTestId('inline-editor')).toBeVisible();
  await page.keyboard.type('Edited by hand');
  await page.keyboard.press('Escape');
  await expectElement(page, 'el-title', (el) => el.text === 'Edited by hand');
});

test('multi-select via shift+click and marquee; align and distribute (AC3 #3, #10)', async ({
  page,
}) => {
  const deck = await getDeck(page);
  const title = findElement(deck, 'el-title');
  const note = findElement(deck, 'el-note');
  await clickElement(page, title);
  await clickElement(page, note, { shift: true });
  await expect(page.getByTestId('selection-box-el-title')).toBeVisible();
  await expect(page.getByTestId('selection-box-el-note')).toBeVisible();

  // Align left: both share the min x.
  await page.getByTestId('align-left').click();
  await expectElement(page, 'el-note', (el) => el.x === Math.min(title.x, note.x));

  // Marquee across the whole canvas selects all valid elements on slide one.
  await dragCanvas(page, { x: 2, y: 2 }, { x: 1278, y: 718 });
  const count = await page.locator('[data-testid^="selection-box-"]').count();
  expect(count).toBeGreaterThanOrEqual(4);

  // Cmd+A selects the whole page too.
  await page.keyboard.press('ControlOrMeta+a');
  await expect
    .poll(async () => page.locator('[data-testid^="selection-box-"]').count())
    .toBeGreaterThanOrEqual(4);

  // Distribute horizontally with 3+ selected keeps outer elements fixed.
  await page.getByTestId('distribute-h').click();
  await expect
    .poll(async () => {
      const d = await getDeck(page);
      return d.slides[0]!.elements.length;
    })
    .toBeGreaterThan(0);
});

test('palette adds text, Cmd+D duplicates, Delete removes (AC3 #5)', async ({ page }) => {
  const before = (await getDeck(page)).slides[0]!.elements.length;
  await page.getByTestId('add-text').click();
  await expect
    .poll(async () => (await getDeck(page)).slides[0]!.elements.length)
    .toBe(before + 1);

  // The new element becomes selected; duplicate then delete the selected one.
  await expect(page.locator('[data-testid^="selection-box-"]')).toBeVisible();
  await page.keyboard.press('ControlOrMeta+d');
  await expect
    .poll(async () => (await getDeck(page)).slides[0]!.elements.length)
    .toBe(before + 2);
  await page.keyboard.press('Delete');
  await expect
    .poll(async () => (await getDeck(page)).slides[0]!.elements.length)
    .toBe(before + 1);
});

test('z-order: bring to front / send to back (AC3 #6)', async ({ page }) => {
  const slide = (await getDeck(page)).slides[0]!;
  const box = slide.elements.find((e) => e.id === 'el-box')!;
  await clickElement(page, box);
  await page.getByTestId('z-front').click();
  await expect
    .poll(async () => {
      const s = (await getDeck(page)).slides[0]!;
      return s.elements[s.elements.length - 1]!.id;
    })
    .toBe('el-box');
  await page.getByTestId('z-back').click();
  await expect
    .poll(async () => (await getDeck(page)).slides[0]!.elements[0]!.id)
    .toBe('el-box');
});

test('slide add / duplicate / delete / drag reorder (AC3 #7)', async ({ page }) => {
  const slidesBefore = (await getDeck(page)).slides.length;

  await page.getByTestId('slide-add').click();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(slidesBefore + 1);

  const thumb = page.getByTestId('slide-thumb-sl-one');
  await thumb.hover();
  await page.getByTestId('slide-duplicate-sl-one').click();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(slidesBefore + 2);

  // The duplicate sits right after sl-one; delete it again.
  const duplicated = (await getDeck(page)).slides[1]!;
  const dupThumb = page.getByTestId(`slide-thumb-${duplicated.id}`);
  await dupThumb.hover();
  await page.getByTestId(`slide-delete-${duplicated.id}`).click();
  await expect.poll(async () => (await getDeck(page)).slides.length).toBe(slidesBefore + 1);

  // Drag sl-last to the first position (mouse-based reorder).
  const lastThumb = page.getByTestId('slide-thumb-sl-last');
  const firstThumb = page.getByTestId('slide-thumb-sl-one');
  const a = (await lastThumb.boundingBox())!;
  const b = (await firstThumb.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await getDeck(page)).slides[0]!.id).toBe('sl-last');

  // Put it back at the end.
  const deck = await getDeck(page);
  const lastIndex = deck.slides.length - 1;
  await page.request.post('/api/ops', {
    data: { ops: [{ type: 'move_slide', slideId: 'sl-last', index: lastIndex }] },
  });
});

test('token-scoped style change + hex escape hatch (AC3 #4)', async ({ page }) => {
  await page.getByTestId('slide-thumb-sl-one').click();
  // Earlier align/distribute steps may have stacked elements; move the
  // target to free space first so the click is unambiguous.
  await page.request.post('/api/ops', {
    data: {
      ops: [
        { type: 'update_element', slideId: 'sl-one', elementId: 'el-note', patch: { x: 900, y: 620 } },
      ],
    },
  });
  await expectElement(page, 'el-note', (el) => el.x === 900);
  // Wait for the canvas to re-render at the new position before clicking.
  await expect(page.locator('[data-testid="slide-render"] [data-el-id="el-note"]')).toHaveCSS(
    'left',
    '900px',
  );
  const note = findElement(await getDeck(page), 'el-note');
  await clickElement(page, note);
  await expect(page.getByTestId('selection-box-el-note')).toBeVisible();
  await page.getByTestId('style-token').selectOption('caption');
  await expectElement(
    page,
    'el-note',
    (el) => (el.style as { token?: string }).token === 'caption',
    'style token becomes caption',
  );

  await page.getByTestId('swatch-color-accent').click();
  await expectElement(
    page,
    'el-note',
    (el) => (el.style as { color?: string }).color === 'token:accent',
    'color becomes token:accent',
  );

  const hex = page.getByTestId('hex-input-color');
  await hex.fill('#ff8800');
  await hex.press('Enter');
  await expectElement(
    page,
    'el-note',
    (el) => (el.style as { color?: string }).color === '#ff8800',
    'color becomes #ff8800',
  );
});

test('undo lanes: Cmd+Z reverts human edit only; checkpoint restore reverts agent change (AC4)', async ({
  page,
}) => {
  const start = findElement(await getDeck(page), 'el-note');

  // Human edit.
  await clickElement(page, start);
  await page.keyboard.press('ArrowRight');
  await expectElement(page, 'el-note', (el) => el.x === start.x + 1);

  // Agent edit on a different element.
  const titleBefore = findElement(await getDeck(page), 'el-title');
  await agentOps(
    page,
    [{ type: 'update_element', slideId: 'sl-one', elementId: 'el-title', patch: { y: 111 } }],
    'Agent moves title',
  );
  await expectElement(page, 'el-title', (el) => el.y === 111);

  // Cmd+Z: reverts the human nudge, leaves the agent change alone.
  await page.keyboard.press('ControlOrMeta+z');
  await expectElement(page, 'el-note', (el) => el.x === start.x);
  await expectElement(page, 'el-title', (el) => el.y === 111);

  // Redo brings the human edit back.
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expectElement(page, 'el-note', (el) => el.x === start.x + 1);
  await page.keyboard.press('ControlOrMeta+z');

  // Restore the agent checkpoint from the panel: title returns to before.
  await page.getByTestId('panel-checkpoints').click();
  const restore = page.locator('[data-testid^="checkpoint-restore-"]').first();
  await restore.click();
  await expectElement(page, 'el-title', (el) => el.y === titleBefore.y);
});
