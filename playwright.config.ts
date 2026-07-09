import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['line'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'on',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node e2e/prepare-deck.mjs && pnpm dev',
    port: 5173,
    reuseExistingServer: false,
    stdout: 'ignore',
    timeout: 60_000,
    env: { PK_DECK_DIR: 'e2e/.deck-run' },
  },
});
