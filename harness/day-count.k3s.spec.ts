import {milestones} from '../src/app/milestones/dates';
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

test('결혼일을 1일로 세고 2월 29일 결혼 주년은 유효한 날짜만 표시한다', async () => {
  const dates = milestones('2026-11-13', '2026-12-05');
  expect(dates.slice(1, 5).map(item => item.date)).toEqual(['2027-01-01','2027-02-20','2027-05-31','2027-09-08']);
  expect(dates.find(item => item.name === '결혼 1주년')?.date).toBe('2027-11-13');
  const leap = milestones('2024-02-29', '2028-02-29');
  expect(leap.filter(item => item.name.endsWith('주년'))).toEqual([{date:'2028-02-29', name:'결혼 4주년'}]);
});

test('홈의 다음 기념일에서 계획 작성·기존 일정·추억으로 이어진다', async ({page}) => {
  const user = {id:1, nickname:'vvue-sky', picture:null};
  let writes = 0;
  await page.clock.setFixedTime(new Date('2026-12-05T12:00:00+09:00'));
  await page.route('**/api/auth/session', route => route.fulfill({json:{user:{name:'하늘'}, expires:'2099-01-01'}}));
  await page.route('**/back/api/**', route => {
    const url = new URL(route.request().url());
    if (route.request().method() !== 'GET') writes++;
    if (url.pathname.endsWith('/calendar-daily')) {
      const day = url.searchParams.get('date');
      const schedules = day === '2027-01-01' ? [] : [{
        scheduleResDto:{id:21,scheduleName:'둘이 산책'}, memoryId:day === '2026-11-13' ? 32 : null,
      }];
      return route.fulfill({json:{schedules}});
    }
    const data = url.pathname.endsWith('/married/info') ? {id:12, marriedDay:'2026-11-13',
      first:user, second:{id:2,nickname:'ilovee.j',picture:null}} : url.pathname.endsWith('/users') ? user : {stage:'complete'};
    return route.fulfill({json:data});
  });
  await page.goto('/main', {waitUntil:'domcontentloaded'});
  const home = page.getByRole('link',{name:'우리 기념일 보기'});
  await expect(home).toContainText('함께한 지 23일째');
  await expect(home).toContainText('우리 50일 · D-27');
  await expect(page.getByText('ilovee.j', {exact:true})).toBeVisible();
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({width, height:844});
    const layout = await page.locator('.fixed-width').evaluate(shell => ({
      shellWidth:shell.scrollWidth, visibleWidth:shell.clientWidth, documentWidth:document.documentElement.scrollWidth,
    }));
    expect(layout.shellWidth).toBe(layout.visibleWidth);
    expect(layout.documentWidth).toBe(width);
  }
  await home.click();
  await page.getByRole('button',{name:/우리 50일/}).click();
  await page.getByRole('link',{name:/이날 계획하기/}).click();
  await expect(page.getByRole('textbox').first()).toHaveValue('우리 50일');
  await expect(page.getByRole('button',{name:'2027-01-01'})).toBeVisible();
  await page.goBack();
  await page.getByRole('button',{name:/우리 100일/}).click();
  await expect(page.getByRole('link',{name:/둘이 산책.*일정 보기/})).toHaveAttribute('href','/d-day/21?date=2027-02-20');
  await page.getByRole('button',{name:'지난 기념일 보기'}).click();
  await page.getByRole('button',{name:/결혼한 날/}).click();
  await expect(page.getByRole('link',{name:/둘이 산책.*추억 보기/})).toHaveAttribute('href','/memory/32');
  expect(writes).toBe(0);
});
