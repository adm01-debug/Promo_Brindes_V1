import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4188', trace: 'off' },
  webServer: {
    command: `PLAYWRIGHT_PORT=4188 npm run preview -- --host 127.0.0.1 --port 4188`,
    url: 'http://127.0.0.1:4188',
    reuseExistingServer: true,
    timeout: 60000,
  },
  projects: [
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
