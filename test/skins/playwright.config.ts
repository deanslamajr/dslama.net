import { defineConfig } from '@playwright/test';

// scripts/test-skins.js sets SKIN_BASE_URL and SKIN_ID. Run the tests with
// `npm run test:skins`, not with the Playwright command.
export default defineConfig({
  testDir: '.',
  outputDir: 'results/playwright',
  snapshotPathTemplate: '{testDir}/screenshots/{arg}{ext}',
  fullyParallel: true,
  workers: 4,
  timeout: 90000,
  reporter: [
    ['dot'],
    ['./reporter.ts'],
    ['html', { open: 'never', outputFolder: 'results/report' }],
  ],
  expect: {
    timeout: 30000,
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      // The default threshold of 0.2 misses a small color change.
      threshold: 0.1,
      maxDiffPixels: 50,
    },
  },
  use: {
    baseURL: process.env.SKIN_BASE_URL,
    browserName: 'chromium',
    colorScheme: 'light',
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
  },
});
