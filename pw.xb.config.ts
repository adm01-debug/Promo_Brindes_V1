import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({
  ...base,
  retries: 0,
  workers: 1,
  reporter: 'line',
  use: { ...base.use, trace: 'off' },
  webServer: { ...base.webServer!, url: 'http://127.0.0.1:4191', command: base.webServer!.command!.replace('${port}', '4191') },
});
