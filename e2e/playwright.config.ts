import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4201';

export default defineConfig({
  testDir: './src',
  projects: [{ name: 'zoneless-chromium', use: { browserName: 'chromium' } }],
  use: {
    baseURL,
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'npm run e2e:start',
    cwd: '..',
    url: baseURL,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000
  }
});
