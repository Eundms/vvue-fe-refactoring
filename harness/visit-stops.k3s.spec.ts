import {randomUUID} from 'node:crypto';
import {devices, expect, test} from '@playwright/test';
import {api, login} from './k3sAccounts';

test.use({...devices['iPhone 13'], defaultBrowserType:'chromium', serviceWorkers:'block'});

test('단건 일정의 장소 순서를 상세와 추억 작성 화면에서 유지한다', async ({page}) => {
  await login(page, 'sky');
  const names = ['사우나미 성수직영점', '와니타 음악감상실', '뉴뉴 성수점'];
  const date = '2026-12-06';
  const {scheduleId} = await api(page, '/schedules', 'POST', {
    scheduleName:'성수 데이트 QA ' + randomUUID().slice(0, 8), scheduleDate:date,
    repeatCycle:'NONREPEAT', plannedStops:names.map(name => ({name})),
  });
  try {
    const visit = await api(page, '/schedules/' + scheduleId + '/visits/' + date, 'GET');
    expect(visit.occurrenceId).toBeGreaterThan(0);
    await page.goto('/d-day/' + scheduleId + '?date=' + date);
    const rows = page.locator('main ol li');
    await expect(rows).toHaveCount(names.length);
    for (const [i, name] of names.entries()) await expect(rows.nth(i)).toContainText(name);
    await page.getByRole('link', {name:'추억 남기기', exact:true}).click();
    for (const [i, name] of names.entries()) {
      await expect(page.getByRole('textbox', {name:'방문 장소 ' + (i + 1), exact:true})).toHaveValue(name);
    }
  } finally {
    await api(page, '/schedules/' + scheduleId, 'DELETE');
  }
});
