import { defineConfig, devices } from '@playwright/test';

// Runs the Lovable app (../app) against the dedicated Supabase test project in ../app/.env.local.
export default defineConfig({
  testDir: './tests',
  outputDir: `test-results${process.env.RUN_TAG ? '-' + process.env.RUN_TAG : ''}`,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: `report-html${process.env.RUN_TAG ? '-' + process.env.RUN_TAG : ''}` }], ['json', { outputFile: `results${process.env.RUN_TAG ? '-' + process.env.RUN_TAG : ''}.json` }]],
  use: {
    baseURL: 'http://localhost:8080',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    viewport: { width: 1366, height: 860 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 } } }],
  webServer: {
    command: 'npm run dev -- --port 8080 --strictPort',
    cwd: process.env.APP_DIR ?? '../app',
    url: 'http://localhost:8080',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
