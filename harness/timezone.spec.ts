import {expect, test} from '@playwright/test';
import {calendarCell, calendarDay} from '../src/utils/calendarDay';
import {formatNotificationTime} from '../src/utils/notificationTime';

for (const zone of ['UTC', 'Asia/Seoul', 'America/Los_Angeles', 'Pacific/Auckland']) {
  test('calendar dates and notification instants in ' + zone, () => {
    const previous = process.env.TZ;
    try {
      process.env.TZ = zone;
      for (const day of ['2024-02-29', '2026-03-08', '2026-11-01']) {
        expect(calendarDay(calendarCell(day))).toBe(day);
      }
      const now = Date.parse('2026-12-04T15:05:00Z');
      for (const stamp of ['2026-12-04T15:00:00Z', '2026-12-05T00:00:00+09:00', '2026-12-05T00:00:00']) {
        expect(formatNotificationTime(stamp, now)).toBe('5분 전');
      }
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  });
}
