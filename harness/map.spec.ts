import {test, expect} from '@playwright/test';
const story = (name: string) => '/iframe.html?id=harness-memory-map--' + name + '&viewMode=story';
test('로딩, 빈 지도, 요청 실패를 구별한다', async ({page}) => {
  await page.goto(story('loading'));
  await expect(page.getByRole('status')).toHaveText('방문 장소를 불러오는 중');
  await page.goto(story('empty'));
  await expect(page.getByRole('link', {name: '달력에서 일정 보기'})).toHaveAttribute('href', '/calendar');
  await page.goto(story('failure'));
  await expect(page.getByRole('alert')).toHaveText('장소를 불러오지 못했어요.');
});
test('검색과 두 지역 필터를 조합하고 최신 방문을 연다', async ({page}) => {
  await page.goto(story('two-visits'));
  const rows = page.getByRole('list', {name: '최근 방문순 장소'}).getByRole('button');
  await expect(rows.first()).toContainText('서울숲 산책길');
  await page.getByRole('searchbox').fill('없는 장소');
  await expect(rows).toHaveCount(0);
  await page.getByRole('button', {name: '전체 장소 보기'}).click();
  await expect(rows).toHaveCount(3);
  await page.getByRole('searchbox').fill('산책길');
  await page.getByLabel('시·도', {exact: true}).selectOption('서울');
  await expect(rows).toHaveCount(2);
  await page.getByLabel('시·군·구', {exact: true}).selectOption('성동구');
  await expect(rows).toHaveCount(1);
  await rows.click();
  const visits = page.getByRole('dialog').getByRole('article');
  await expect(visits).toHaveCount(2);
  await expect(visits.first().locator('time')).toHaveText('2025-05-11');
  await expect(visits.last().locator('time')).toHaveText('2025-05-01');
  for (const name of ['하늘', '바다']) {
    await expect(visits.first().getByText(name + '의 2025-05-11 후기')).toBeVisible();
  }
  await visits.first().getByRole('button', {name: '다음 사진'}).click();
  await expect(visits.first().getByText('2 / 2')).toBeVisible();
  await expect(visits.last().getByText('1 / 2')).toBeVisible();
  await expect(visits.first().getByRole('link')).toHaveAttribute('href', '/memory/11');
});
