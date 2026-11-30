import {test, expect} from '@playwright/test';
import {login} from './k3sAccounts';

test('결혼일과 다가오는 일정의 전날·당일·다음 날', async ({page}) => {
  await login(page, 'sky');
  // 공유 계정의 실제 기념일을 변경하지 않고 윤일을 경계로 화면을 검증한다.
  await page.route('**/married/info', async route => {
    const response = await route.fetch();
    await route.fulfill({response, json: {...await response.json(), marriedDay: '2028-02-29'}});
  });
  await page.route('**/schedules/dday?*', route => route.fulfill({json: {
    scheduleResDtoList: [{id: 1, curDate: '2028-02-29', scheduleName: '윤일 데이트', dateType: 'NORMAL', repeatCycle: 'NONREPEAT'}],
  }}));
  for (const [day, caption, countdown] of [
    ['2028-02-28', '결혼까지 D-1', 'D-1'],
    ['2028-02-29', '함께한 지 1일째', 'D-day'],
    ['2028-03-01', '함께한 지 2일째', ''],
  ]) {
    await page.clock.setFixedTime(new Date(day + 'T00:01:00+09:00'));
    await page.goto('/main', {waitUntil: 'domcontentloaded'});
    await expect(page.getByText(caption, {exact: true})).toBeVisible();
    const loaded = page.waitForResponse(response => response.url().includes('/schedules/dday?'));
    await page.goto('/d-day', {waitUntil: 'domcontentloaded'});
    const list = page.getByRole('region', {name: '디데이 목록'});
    await expect(list).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await loaded;
    if (countdown) {
      await expect(list.getByText('윤일 데이트')).toBeVisible();
      await expect(list.getByText(countdown, {exact: true})).toBeVisible();
    } else {
      await expect(list.getByText('윤일 데이트')).toHaveCount(0);
    }
  }
});
