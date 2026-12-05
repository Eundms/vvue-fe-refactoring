import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: ['map.spec.ts', 'timezone.spec.ts', 'photo-upload.spec.ts'], workers: 1,
  reporter: [['list'], ['junit', {outputFile: 'harness-results/web.xml'}]],
  outputDir: 'harness-results/browser',
  use: {baseURL: 'http://127.0.0.1:6186', viewport: {width: 390, height: 844},
    channel: process.env.VVUE_BROWSER_CHANNEL || undefined, screenshot: 'only-on-failure'},
  webServer: {command: 'python3 -m http.server 6186 --bind 127.0.0.1 --directory ../harness-static',
    url: 'http://127.0.0.1:6186/iframe.html', reuseExistingServer: false},
});
