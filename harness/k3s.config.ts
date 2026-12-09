import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: ['k3s.spec.ts', 'calendar-memory.k3s.spec.ts', 'plan-memory-independence.k3s.spec.ts', 'map-place-edit.k3s.spec.ts', 'memory-letter.k3s.spec.ts', 'memory-draft.k3s.spec.ts', 'memory-footer.k3s.spec.ts', 'notification-settings.k3s.spec.ts', 'mobile-scroll.k3s.spec.ts', 'invite-recovery.k3s.spec.ts', 'day-count.k3s.spec.ts', 'ego-push.k3s.spec.ts', 'anniversary.k3s.spec.ts', 'seasonal-mail.k3s.spec.ts'], workers: 1, timeout: 120_000,
  outputDir: 'harness-results/k3s', reporter: [['list']],
  use: {timezoneId: 'Asia/Seoul', baseURL: 'http://localhost:18080', channel: process.env.VVUE_BROWSER_CHANNEL || undefined,
    viewport: {width: 390, height: 844}, actionTimeout: 12_000, trace: 'off', video: 'off'},
});
