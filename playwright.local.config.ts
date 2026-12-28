import { defineConfig } from '@playwright/test';

// Cópia local do playwright.config.ts com `webServer` desligado: o build daqui
// leva ~2 min e o webServer desiste em 60s. O preview é subido à mão.
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4179',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    { name: 'desktop-chromium', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } } },
  ],
});