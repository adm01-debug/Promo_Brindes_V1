import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({
  ...base,
  retries: 2,
  workers: 1,
  reporter: 'line',
  use: { ...base.use, trace: 'off' },
  webServer: { ...base.webServer!, url: 'http://127.0.0.1:4195', timeout: 300000, command: base.webServer!.command!.replace('${port}', '4195') },
});
