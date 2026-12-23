import {defineConfig, devices} from '@playwright/test';

// Run against a local Next server. No k3s accounts or auth state required.
const server = new URL(process.env.VVUE_TASTE_URL ?? 'http://127.0.0.1:18629');
if (server.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(server.hostname)) {
  throw Error('VVUE_TASTE_URL must be an HTTP loopback address');
}

export default defineConfig({
  testDir: '.',
  testMatch: ['taste.spec.ts','bucket.spec.ts'],
  workers: 1,
  timeout: 90_000,
  expect: {timeout: 15_000},
  reporter: 'list',
  outputDir: 'harness-results/taste',
  use: {
    ...devices['iPhone 13'],
    browserName: 'webkit',
    deviceScaleFactor: 1,
    viewport: {width: 390, height: 844},
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    baseURL: server.origin,
    serviceWorkers: 'block',
    actionTimeout: 15_000,
    screenshot: 'only-on-failure',
  },
});
