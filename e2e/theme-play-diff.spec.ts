import { expect, test } from '@playwright/test';
import { agentOps, getDeck, openEditor } from './helpers';

test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test('theme switch keeps geometry, changes colors, embeds show badge (AC2)', async ({ page }) => {
  const before = await getDeck(page);
  const geometryOf = (d: typeof before) =>
    d.slides.map((s) => ({
      id: s.id,
      els: s.elements.map((e) => ({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h })),
    }));
  const beforeGeometry = JSON.stringify(geometryOf(before));
  const beforeBg = await page
    .locator('[data-testid="slide-render"] .pk-slide')
    .evaluate((el) => getComputedStyle(el).backgroundColor);

  await page.getByTestId('theme-select').selectOption('dark-tech');
  await expect
    .poll(async () => (await getDeck(page)).meta.theme)
    .toBe('dark-tech');

  const after = await getDeck(page);
  expect(JSON.stringify(geometryOf(after))).toBe(beforeGeometry);

  const afterBg = await page
    .locator('[data-testid="slide-render"] .pk-slide')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(afterBg).not.toBe(beforeBg);

  // html-embed content is outside theming and flagged in the editor (D4).
  await page.getByTestId('slide-thumb-sl-embed').click();
  const badge = page.locator('[data-testid="slide-render"] .pk-embed-badge');
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText('theme not applied');

  await page.getByTestId('theme-select').selectOption('minimal-light');
  await expect.poll(async () => (await getDeck(page)).meta.theme).toBe('minimal-light');
});

test('play mode: fullscreen surface + keyboard navigation (AC11)', async ({ page }) => {
  await page.getByTestId('play-btn').click();
  await expect(page.getByTestId('play-mode')).toBeVisible();
  await expect(page.getByTestId('play-counter')).toContainText('1 /');

  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('play-counter')).toContainText('2 /');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('play-counter')).toContainText('1 /');
  await page.keyboard.press('End');
  const total = (await getDeck(page)).slides.length;
  await expect(page.getByTestId('play-counter')).toContainText(`${total} / ${total}`);

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('play-mode')).not.toBeVisible();
});

test('presenter view shows notes and next slide, synced navigation (AC11)', async ({ page }) => {
  await page.goto('/?presenter=1');
  await expect(page.getByTestId('presenter-view')).toBeVisible();
  await expect(page.getByTestId('presenter-notes')).toContainText('First slide notes');
  await expect(page.getByTestId('presenter-next')).toBeVisible();

  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('presenter-counter')).toContainText('2 /');
  await expect(page.getByTestId('presenter-notes')).toContainText('Embed slide notes');
});

test('pin + note flow exposes selection to agents; prompt bar queues prompts (AC7/AC13 UI)', async ({
  page,
}) => {
  const deck = await getDeck(page);
  const title = deck.slides[0]!.elements[0]!;
  // Select an element on the canvas, add a note, pin it.
  const { clickElement } = await import('./helpers');
  await clickElement(page, title);
  await page.getByTestId('pin-note').fill('make this pop');
  await page.getByTestId('pin-btn').click();
  await expect(page.getByTestId('pin-indicator')).toBeVisible();

  // The pin (with note) is what get_selection returns to agents.
  const sel = await (await page.request.get('/api/selection')).json();
  expect(sel.pin.elements[0].elementId).toBe(title.id);
  expect(sel.pin.note).toBe('make this pop');

  // Prompt submitted with no waiting agent gets queued for the next wait.
  await page.getByTestId('prompt-input').fill('turn this into a headline');
  await page.getByTestId('prompt-send').click();
  await expect(page.getByTestId('prompt-sent')).toContainText('queued');

  // A later wait_for_prompt (server API) receives the queued prompt + pin.
  const waited = await (
    await page.request.get('/api/prompt/wait?timeoutMs=3000')
  ).json();
  expect(waited.status).toBe('prompt');
  expect(waited.text).toBe('turn this into a headline');
  expect(waited.pin.elements[0].elementId).toBe(title.id);

  await page.getByTestId('pin-clear').click();
  await expect(page.getByTestId('pin-btn')).toBeVisible();
});

test('guide panel edits the deck guide that get_guidelines merges (AC8 UI)', async ({ page }) => {
  await page.getByTestId('panel-guide').click();
  await expect(page.getByTestId('guide-panel')).toBeVisible();
  await page.getByTestId('guide-content').fill('Audience: engineers. Keep terminology exact.');
  await page.getByTestId('guide-save').click();
  await expect(page.getByTestId('toast-info')).toContainText('Guide saved');

  const merged = (await (await page.request.get('/api/guidelines')).json()) as { merged: string };
  expect(merged.merged).toContain('Audience: engineers. Keep terminology exact.');
});

test('diff view: agent checkpoint lists changes, highlights canvas, previews before state (AC14)', async ({
  page,
}) => {
  const before = await getDeck(page);
  const end = before.slides.find((s) => s.id === 'sl-last')!.elements[0]!;

  await agentOps(
    page,
    [
      { type: 'update_element', slideId: 'sl-last', elementId: 'el-end', patch: { x: end.x + 80 } },
      {
        type: 'add_element',
        slideId: 'sl-last',
        element: { id: 'el-diff-new', type: 'text', x: 60, y: 60, w: 300, h: 40, text: 'added by agent' },
      },
    ],
    'Diff demo change',
  );

  await page.getByTestId('panel-diff').click();
  const range = page.locator('[data-testid^="range-cp-"]').first();
  await expect(range).toBeVisible();
  await expect(range).toContainText('agent');
  await range.click();

  // Change list classifies the two ops.
  await expect(page.getByTestId('diff-item-el-end')).toContainText('moved');
  await expect(page.getByTestId('diff-item-el-diff-new')).toContainText('added');

  // Clicking a change navigates + highlights it on the canvas.
  await page.getByTestId('diff-item-el-end').click();
  await expect(page.getByTestId('diff-highlight-el-end')).toBeVisible();

  // Before-state preview toggle.
  await page.getByTestId('diff-before-toggle').check();
  await expect(page.getByTestId('canvas-container')).toContainText('Previewing state before');
  // In the before state the agent-added element does not exist.
  await expect(page.locator('[data-testid="slide-render"] [data-el-id="el-diff-new"]')).toHaveCount(0);
  await page.getByTestId('diff-before-toggle').uncheck();
  await expect(page.locator('[data-testid="slide-render"] [data-el-id="el-diff-new"]')).toHaveCount(1);
});

test('R3-01: closing the Changes panel exits before-preview and unlocks the canvas', async ({
  page,
}) => {
  await agentOps(
    page,
    [{ type: 'update_element', slideId: 'sl-one', elementId: 'el-title', patch: { y: 205 } }],
    'R3-01 fixture change',
  );
  await page.getByTestId('panel-diff').click();
  await page.locator('[data-testid^="range-cp-"]').first().click();
  await page.getByTestId('diff-before-toggle').check();
  await expect(page.getByTestId('canvas-container')).toContainText('Previewing state before');

  // Close the panel from the topbar — preview must not survive.
  await page.getByTestId('panel-diff').click();
  await expect(page.getByTestId('diff-panel')).not.toBeVisible();
  await expect(page.getByTestId('canvas-container')).not.toContainText('Previewing state before');

  // Canvas editing works again: double-click opens the inline editor.
  const deck = await getDeck(page);
  const title = deck.slides[0]!.elements.find((e) => e.id === 'el-title')!;
  const stage = await page.getByTestId('canvas-stage').boundingBox();
  const scale = stage!.width / 1280;
  await page.mouse.dblclick(
    stage!.x + (title.x + title.w / 2) * scale,
    stage!.y + (title.y + title.h / 2) * scale,
  );
  await expect(page.getByTestId('inline-editor')).toBeVisible();
  await page.keyboard.press('Escape');
});

test('R3-02: before-preview blocks all deck mutations (theme, undo) with feedback', async ({
  page,
}) => {
  const themeBefore = (await getDeck(page)).meta.theme ?? (await getDeck(page)).meta.designSet;
  await page.getByTestId('panel-diff').click();
  await page.locator('[data-testid^="range-"]').first().click();
  await page.getByTestId('diff-before-toggle').check();

  // Theme switch from the topbar must be rejected while previewing.
  await page.getByTestId('theme-select').selectOption('bold-business');
  await expect(page.getByTestId('toast-error')).toContainText('미리보기');
  await expect
    .poll(async () => {
      const d = await getDeck(page);
      return d.meta.theme ?? d.meta.designSet;
    })
    .toBe(themeBefore);

  // Undo is also blocked during preview.
  await page.getByTestId('undo-btn').click();
  await expect(page.getByTestId('toast-error').first()).toBeVisible();

  await page.getByTestId('diff-before-toggle').uncheck();
  await page.getByTestId('diff-close').click();
  await page.getByTestId('panel-diff').click();
});

test('R3-03: html-embed badge is actually visible inside the element bounds', async ({ page }) => {
  await page.getByTestId('slide-thumb-sl-embed').click();
  const badge = page.locator('[data-testid="slide-render"] .pk-embed-badge');
  await expect(badge).toBeVisible();
  const badgeBox = (await badge.boundingBox())!;
  const embedBox = (await page
    .locator('[data-testid="slide-render"] [data-el-id="el-embed"]')
    .boundingBox())!;
  // Clipped-away badges still report visible; assert real containment.
  expect(badgeBox.y).toBeGreaterThanOrEqual(embedBox.y - 1);
  expect(badgeBox.y + badgeBox.height).toBeLessThanOrEqual(embedBox.y + embedBox.height + 1);
  expect(badgeBox.x).toBeGreaterThanOrEqual(embedBox.x - 1);
});

test('R5-01: unsaved guide edits survive scope switches with a dirty marker', async ({ page }) => {
  await page.getByTestId('panel-guide').click();
  await expect(page.getByTestId('guide-content')).toBeEnabled();
  await page.getByTestId('guide-content').fill('아직 저장 안 한 초안');
  await expect(page.getByTestId('guide-dirty')).toBeVisible();

  // Switch to global and back: the draft must survive.
  await page.getByTestId('guide-scope-global').click();
  await page.getByTestId('guide-scope-deck').click();
  await expect(page.getByTestId('guide-content')).toHaveValue('아직 저장 안 한 초안');

  await page.getByTestId('guide-save').click();
  await expect(page.getByTestId('toast-info')).toContainText('Guide saved');
  await expect(page.getByTestId('guide-dirty')).not.toBeVisible();
});
