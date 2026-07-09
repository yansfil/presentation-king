import { expect, test } from '@playwright/test';

test('editor shell loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('deck-title')).toBeVisible({ timeout: 15_000 });
});
