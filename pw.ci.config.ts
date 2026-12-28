import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: [/e2e\/smoke\.spec\.ts$/, /e2e\/zz-sonda\.spec\.ts$/],
  timeout: 30_000,
  retries: 2,
  workers: 1,
  reporter: [['line']],
  use: { baseURL: `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT || 4177}`, trace: 'off' },
  projects: [
    { name: 'desktop-firefox', testIgnore: /\.mobile\.spec\.ts$/, use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-webkit', testIgnore: /\.mobile\.spec\.ts$/, use: { ...devices['Desktop Safari'] } },
  ],
});
