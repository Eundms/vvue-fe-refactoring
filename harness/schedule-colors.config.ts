import {defineConfig} from '@playwright/test';

const baseURL = 'http://127.0.0.1:3228';
export default defineConfig({
  testDir: '.',
  testMatch: 'schedule-colors.spec.ts',
  outputDir: 'harness-results/schedule-colors',
  timeout: 90000,
  workers: 1,
  use: {baseURL, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block'},
  webServer: {
    command: 'npm run dev -- -H 127.0.0.1 -p 3228',
    cwd: '..',
    url: baseURL + '/calendar',
    reuseExistingServer: false,
  },
});
