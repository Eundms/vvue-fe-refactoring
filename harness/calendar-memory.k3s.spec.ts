import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {devices, expect, test, type Page} from '@playwright/test';
import {api, login} from './k3sAccounts';

test.use({...devices['iPhone 13'], defaultBrowserType: 'chromium', serviceWorkers: 'block'});

test('달력에서 같은 날의 추억을 두 사람이 작성하고 각자 기록만 수정한다', async ({page, browser, baseURL}) => {
  const peer = await browser.newPage({...devices['iPhone 13'], baseURL, serviceWorkers:'block'});
  const title = '달력 추억 ' + randomUUID().slice(0, 8);
  const date = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  const day = (p: Page) => p.getByRole('textbox', {name:'하루를 돌아보며'});
  const place = (p: Page) => p.getByRole('textbox', {name:'이곳에서의 추억'});

  async function open(p: Page, label: string) {
    await p.goto('/calendar?date=' + date);
    const row = p.getByRole('button', {name:new RegExp(title)}).locator('../..');
    await row.getByRole('link', {name:label, exact:true}).tap();
  }
  async function fill(p: Page, note: string) {
    await day(p).fill(note + ' 하루');
    await place(p).fill(note + ' 산책');
  }
  async function save(p: Page) {
    await p.getByRole('button', {name:'저장하기', exact:true}).tap();
    await expect(p).toHaveURL(/\/memory\/\d+$/, {timeout:30_000});
    return new URL(p.url()).pathname;
  }
  async function create(p: Page, note: string, rating: number) {
    await open(p, '추억 작성');
    await expect(p).toHaveURL(/\/memory\/create\?/);
    await expect(day(p)).toHaveValue('');
    await expect(place(p)).toHaveValue('');
    await expect(p.getByLabel('방문 장소 1', {exact:true})).toHaveValue('서울숲');
    await fill(p, note);
    await p.getByLabel(rating + '점', {exact:true}).check();
    await p.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname, '../public/images/icon-192x192.png'));
    return save(p);
  }
  async function checkEditor(p: Page, path: string, note: string, rating: number) {
    await open(p, '내 추억 수정');
    await expect(p).toHaveURL(new URL(path + '/edit', baseURL).href);
    await expect(day(p)).toHaveCount(1);
    await expect(place(p)).toHaveCount(1);
    await expect(day(p)).toHaveValue(note + ' 하루');
    await expect(place(p)).toHaveValue(note + ' 산책');
    await expect(p.getByLabel(rating + '점', {exact:true})).toBeChecked();
    await expect(p.getByRole('button', {name:'이날의 대표 사진 1 삭제'})).toBeVisible();
  }

  let scheduleId: number | undefined;
  try {
    await login(page, 'sky');
    await login(peer, 'sea');
    expect((await api(page, '/users', 'GET')).id).not.toBe((await api(peer, '/users', 'GET')).id);
    scheduleId = (await api(page, '/schedules', 'POST', {
      scheduleName:title, scheduleDate:date, repeatCycle:'NONREPEAT', plannedStops:[{name:'서울숲'}],
    })).scheduleId;
    const path = await create(page, '첫 기록', 4);
    await checkEditor(page, path, '첫 기록', 4);
    expect(await create(peer, '두 번째 기록', 5)).toBe(path);

    await checkEditor(peer, path, '두 번째 기록', 5);
    await fill(peer, '두 번째 수정');
    expect(await save(peer)).toBe(path);
    await checkEditor(page, path, '첫 기록', 4);
    await fill(page, '첫 수정');
    expect(await save(page)).toBe(path);

    await checkEditor(peer, path, '두 번째 수정', 5);
    await checkEditor(page, path, '첫 수정', 4);
  } finally {
    try {
      if (scheduleId) await api(page, '/schedules/' + scheduleId, 'DELETE');
    } finally {
      await peer.context().close();
    }
  }
});
