import {api, login} from './k3sAccounts';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import type {GetNotificationProps} from '../src/apis/notificationApi';
import {observeInbox} from './reminders/observeInbox';
import {test, expect, type Page} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';

async function upload(page: Page, size: number) {
  return page.evaluate(async size => {
    const file = await fetch('/images/icon-' + size + 'x' + size + '.png');
    const form = new FormData();
    form.append('picture', await file.blob(), 'visit.png');
    form.append('meta', new Blob([JSON.stringify({usedFor:'MARRIED_RELATED'})], {type:'application/json'}));
    const response = await fetch('/back/api/pictures/upload/single', {method:'POST', body:form,
      headers: {Authorization: localStorage.accessToken}});
    if (!response.ok) throw Error('photo HTTP ' + response.status);
    return Number((await response.json()).pictureId);
  }, size);
}

async function photoDigest(page: Page, id: number) {
  return page.evaluate(async id => {
    const response = await fetch('/back/api/pictures/content/' + id, {
      cache: 'no-store', headers: {Authorization: localStorage.accessToken}
    });
    if (!response.ok) throw Error('사진 조회 HTTP ' + response.status);
    const image = await response.blob();
    const bitmap = await createImageBitmap(image);
    bitmap.close();
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await image.arrayBuffer())));
  }, id);
}

test('프로필 응답을 기다리는 동안 입력한 애칭을 유지한다', async ({page}) => {
  await login(page, 'sky');
  let release!: () => void;
  const gate = new Promise<void>(resolve => {release = resolve;});
  await page.route('**/back/api/users', async route => {
    const response = await route.fetch();
    await gate;
    await route.fulfill({response});
  });
  const received = page.waitForResponse(res => new URL(res.url()).pathname === '/back/api/users');
  await page.goto('/user/profile');
  const field = page.getByRole('textbox');
  try {
    await field.fill('직접 입력한 애칭');
  } finally {
    release();
  }
  await (await received).finished();
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect(field).toHaveValue('직접 입력한 애칭');
});

test('서울 성동구 최신 방문 열기와 공유 사진을 쓴 방문 삭제', async ({browser, page, baseURL}, info) => {
  const partner = await browser.newContext({baseURL, viewport: {width:390, height:844}});
  const pages = [page, await partner.newPage()];
  const placeName = '서울숲 산책길 ' + randomUUID().slice(0, 8);
  const place = {place_name:placeName, address_name:'서울특별시 성동구 뚝섬로', x:'127.040', y:'37.546'};
  const dates = ['2025-05-01', '2025-05-11'];
  let sharedPhoto: number | undefined;
  const schedules: number[] = [];
  const memories = new Set<number>();
  const unassignedPhotos = new Set<number>();
  try {
    await expect.poll(async () => (await page.request.get('/auth')).status(), {timeout:30_000}).toBe(200);
    await Promise.all([login(pages[0], 'sky'), login(pages[1], 'sea')]);
    for (const date of dates) {
      const title = '둘이 걸은 서울숲 ' + date;
      const {scheduleId} = await api(page, '/schedules', 'POST', {scheduleName:title, scheduleDate:date,
        repeatCycle:'NONREPEAT', plannedStops:[{name:placeName, address:'서울특별시 성동구 뚝섬로', lat:37.546, lng:127.04}]});
      schedules.push(scheduleId);
      if (date === dates[0]) {
        await page.goto('/d-day/' + scheduleId);
        await expect(page.getByRole('heading', {name:title})).toBeVisible();
        await expect(page.getByText('서울특별시 성동구 뚝섬로', {exact:true})).toBeVisible();
        await expect(page.getByRole('textbox')).toHaveCount(0);
        await page.context().grantPermissions(['clipboard-read','clipboard-write'], {origin:'http://localhost:18080'});
        await page.getByRole('button', {name:'주소 복사'}).click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('서울특별시 성동구 뚝섬로');
        await expect(page.getByRole('link', {name:'카카오맵으로 보기'})).toHaveAttribute('href',
          'https://map.kakao.com/link/map/' + encodeURIComponent(placeName) + ',37.546,127.04');
        await expect(page.getByRole('link', {name:'이날 장소 수정'})).toHaveCount(0);
        await page.getByRole('link', {name:'일정 수정'}).click();
        await expect(page).toHaveURL(new RegExp('/d-day/' + scheduleId + '/edit$'));
        await expect(page.getByText('서울특별시 성동구 뚝섬로', {exact:true})).toBeVisible();
        await page.getByRole('button', {name:'저장하기', exact:true}).click();
        await expect(page).toHaveURL(new RegExp('/d-day/' + scheduleId + '$'));
        await expect(page.getByText('서울특별시 성동구 뚝섬로', {exact:true})).toBeVisible();
        await page.goto('/memory/create?scheduleId=' + scheduleId + '&scheduleDate=' + date);
        const name = page.getByRole('textbox', {name:'방문 장소 1'});
        await expect(name).toHaveValue(placeName);
        const label = page.getByText('장소', {exact:true}).first();
        const search = page.getByRole('button', {name:'지도에서 장소 찾기'});
        await expect(search).toBeVisible();
        const [labelBox, buttonBox, inputBox] = await Promise.all([label.boundingBox(), search.boundingBox(), name.boundingBox()]);
        expect(labelBox && buttonBox && inputBox && labelBox.x + labelBox.width <= buttonBox.x
          && labelBox.y < buttonBox.y + buttonBox.height && buttonBox.y < labelBox.y + labelBox.height
          && inputBox.y >= buttonBox.y + buttonBox.height).toBeTruthy();
        const placeNote = page.getByPlaceholder('이곳에서 둘이 무엇을 했나요?');
        const dayNote = page.getByPlaceholder('하루를 돌아보면 어떤 기억이 남나요?');
        await placeNote.fill('서울숲 벤치에서 둘이 사진을 찍었다.');
        await dayNote.fill('오랜만에 천천히 걸어서 좋았다.');
        await expect(placeNote).toHaveValue('서울숲 벤치에서 둘이 사진을 찍었다.');
        await name.fill('서울숲');
        await name.blur();
        await page.screenshot({path:info.outputPath('place-field.png')});
        await search.click();
        await expect(page.locator('.react-modal-sheet-content').getByRole('textbox')).toBeVisible();
        await page.goto('/main');
      }
      for (const [i, actor] of pages.entries()) {
        const cover = await upload(actor, 384);
        unassignedPhotos.add(cover);
        if (date === dates[0] && i === 0) sharedPhoto = cover;
        const photo = i === 0 && sharedPhoto !== undefined ? sharedPhoto : await upload(actor, 256);
        expect(photo).toBeGreaterThan(0);
        if (photo !== sharedPhoto) unassignedPhotos.add(photo);
        const {memoryId} = await api(actor, '/memory', 'POST', {scheduleId, scheduleName:title,
          scheduleDate:date, pictureId:cover, comment:'함께 걸은 날',
          placeMemories:[{place, rating:i === 0 ? 4 : 5, pictureIds:[photo], comment:['하늘','바다'][i] + '의 산책 ' + date}]});
        memories.add(memoryId);
        unassignedPhotos.delete(photo);
        unassignedPhotos.delete(cover);
      }
    }
    expect(memories.size).toBe(2);
    for (const [i, actor] of pages.entries()) {
      await actor.goto('/memory-map');
      await actor.getByRole('searchbox').fill(placeName);
      await actor.getByLabel('시·도', {exact:true}).selectOption('서울');
      await actor.getByLabel('시·군·구', {exact:true}).selectOption('성동구');
      const rows = actor.getByRole('list', {name:'최근 방문순 장소'}).getByRole('button');
      await expect(rows).toHaveCount(1);
      await expect(rows).toContainText('추억 2개');
      const pin = actor.getByRole('button', {name:placeName + ' 추억 열기', exact:true});
      await expect.poll(() => pin.locator('img').evaluateAll(imgs => imgs.some(img => img instanceof HTMLImageElement && img.naturalWidth > 0))).toBe(true);
      await pin.click();
      const visits = actor.getByRole('dialog').getByRole('article');
      await expect(visits).toHaveCount(2);
      for (const [index, date] of [...dates].reverse().entries()) {
        const visit = visits.nth(index);
        await expect(visit.locator('time')).toHaveText(date);
        for (const author of ['하늘','바다']) await expect(visit.getByText(author + '의 산책 ' + date)).toBeVisible();
        await expect(visit.getByRole('button', {name:'다음 사진'})).toBeEnabled();
      }
      const authors = visits.first().getByRole('group', {name:'이곳에서 남긴 두 사람의 추억'});
      await expect(authors.locator('[data-own] > span')).toHaveText(i === 0 ? '하늘' : '바다');
      await expect(authors.locator(':scope > div:not([data-own]) > span')).toHaveText(i === 0 ? '바다' : '하늘');
      await actor.screenshot({path:info.outputPath('visits-' + i + '.png')});
      await visits.first().getByRole('link').click();
      await expect(actor).toHaveURL(new RegExp('/memory/' + [...memories][1] + '$'));
      for (const author of ['하늘','바다'])
        await expect(actor.getByText(author + '의 산책 ' + dates[1], {exact:true})).toBeVisible();
      await expect(actor.getByRole('region', {name:'방문한 장소 지도'}).getByLabel('1번째 장소 ' + placeName)).toBeVisible();
      await expect(actor.getByRole('heading', {level:2})).toHaveText(['우리의 하루, 서로의 한마디', '장소별 추억']);
      await expect(actor.getByLabel('하늘의 별점 4점')).toBeVisible();
      await expect(actor.getByLabel('바다의 별점 5점')).toBeVisible();
      await actor.screenshot({path:info.outputPath('latest-' + i + '.png')});
    }

    const [olderId, newerId] = [...memories];
    const before = await api(page, '/memory/' + olderId, 'GET');
    // Delete the older visit, whose cover and place photo use exactly the same ID.
    const newer = await api(page, '/memory/' + newerId, 'GET');
    const newerPhotos: number[] = newer.placeMemories[0].pictures.map((p: {id:number}) => p.id);
    expect(newerPhotos).toContain(sharedPhoto);
    const expectedPhotos = await Promise.all(newerPhotos.map(id => photoDigest(page, id)));
    expect(before.userMemories.some((m: {picture:{id:number}}) => m.picture.id === sharedPhoto)).toBe(true);
    expect(before.placeMemories[0].pictures.map((p: {id:number}) => p.id)).toContain(sharedPhoto);
    expect(newerPhotos).toHaveLength(2);
    await api(page, '/memory/' + olderId, 'DELETE');
    memories.delete(olderId);
    for (const [i, actor] of pages.entries()) {
      await expect(api(actor, '/memory/' + olderId, 'GET')).rejects.toThrow('HTTP 404');
      expect(await api(actor, '/memory/' + newerId, 'GET')).toEqual(newer);
      expect(await Promise.all(newerPhotos.map(id => photoDigest(actor, id)))).toEqual(expectedPhotos);
      await actor.goto('/memory-map');
      await actor.getByRole('searchbox').fill(placeName);
      await actor.getByRole('button', {name:placeName + ' 추억 열기', exact:true}).click();
      const remaining = actor.getByRole('dialog').getByRole('article');
      await expect(remaining).toHaveCount(1);
      await expect(remaining.locator('time')).toHaveText(dates[1]);
      for (const author of ['하늘', '바다']) {
        await expect(remaining.getByText(author + '의 산책 ' + dates[1])).toBeVisible();
      }
      await actor.screenshot({path:info.outputPath('after-deletion-' + i + '.png')});
    }
  } finally {
    const errors: string[] = [];
    for (const path of [...Array.from(memories, id => '/memory/' + id),
      ...schedules.map(id => '/schedules/' + id), ...Array.from(unassignedPhotos, id => '/pictures/single/' + id)]) {
      try { await api(page, path, 'DELETE'); } catch { errors.push(path); }
    }
    await partner.close();
    expect.soft(errors, '이번 실행에서 만든 테스트 데이터 정리').toEqual([]);
  }
});

test('반복 일정의 시작일과 월말·윤일을 달력과 디데이에 반영한다', async ({page}) => {
  await login(page, 'sky');
  const ids: number[] = [];
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul'}).format(new Date());
  try {
    for (const [cycle, start, valid, skipped] of [
      ['MONTHLY', '2032-01-31', ['2032-01-31', '2032-03-31'], ['2031-12-31', '2032-02-29', '2032-04-30']],
      ['YEARLY', '2032-02-29', ['2032-02-29', '2036-02-29'], ['2028-02-29', '2033-02-28', '2100-02-28']]
    ] as const) {
      const {scheduleId} = await api(page, '/schedules', 'POST', {
        scheduleName:'반복 검증 ' + randomUUID().slice(0,8), scheduleDate:start, repeatCycle:cycle
      });
      ids.push(scheduleId);
      const daily = async (date: string) => (await api(page, '/schedules/calendar-daily?date=' + date, 'GET'))
        .schedules.map((row: {scheduleResDto:{id:number}}) => row.scheduleResDto.id);
      for (const date of valid) {
        const [year, month] = date.split('-');
        const calendar = await api(page, '/schedules/calendar?year=' + year + '&month=' + month, 'GET');
        expect(calendar.scheduledDates).toContain(date);
        expect(await daily(date)).toContain(scheduleId);
      }
      for (const date of skipped) expect(await daily(date)).not.toContain(scheduleId);
      const detail = await api(page, '/schedules/' + scheduleId, 'GET');
      if (today <= start) expect(detail.curDate).toBe(start);
      expect(await daily(detail.curDate)).toContain(scheduleId);
      let cursor = -1;
      for (;;) {
        const list = await api(page, '/schedules/dday?size=20&idCursor=' + cursor, 'GET');
        const found = list.scheduleResDtoList.find((row: {id:number}) => row.id === scheduleId);
        if (found) {
          expect(found.curDate).toBe(detail.curDate);
          break;
        }
        expect(list.hasNext).toBe(true);
        expect(list.lastId).not.toBe(cursor);
        cursor = list.lastId;
      }
    }
  } finally {
    for (const id of ids) await api(page, '/schedules/' + id, 'DELETE');
  }
});

test('두 계정에서 반복 일정 SSE 알림을 누르면 해당 회차의 달력이 열린다', async ({browser, page, baseURL}) => {
  test.setTimeout(240_000);
  const partner = await browser.newContext({baseURL, timezoneId:'Asia/Seoul', viewport:{width:390, height:844}});
  const pages = [page, await partner.newPage()];
  const title = '월말 산책 ' + randomUUID().slice(0, 12);
  const occurrence = '2032-03-31';
  const message = '일정(' + title + ')이 1일 남았어요';
  let scheduleId: number | undefined;
  try {
    await Promise.all([login(page, 'sky'), login(pages[1], 'sea')]);
    scheduleId = (await api(page, '/schedules', 'POST', {
      scheduleName:title, scheduleDate:'2032-01-31', repeatCycle:'MONTHLY'
    })).scheduleId;
    await Promise.all(pages.map(async actor => {
      await observeInbox(actor);
      await actor.goto('/notification', {waitUntil:'domcontentloaded'});
      await actor.waitForFunction(() => window.observedInboxIds.length > 0);
      await expect(actor.getByText(message, {exact:true})).toHaveCount(0);
    }));

    await promisify(execFile)('python3', [join(__dirname, 'reminders', 'deliver.py'),
      String(scheduleId), title, occurrence]);
    const recipients = await Promise.all(pages.map(async actor => {
      const link = actor.getByRole('link').filter({hasText:message});
      await expect(link).toBeVisible({timeout:20_000});
      const inbox = await api(actor, '/notify?nextCursor=-1&size=15', 'GET');
      const matches = inbox.vvueNotificationResDtoList.filter((row: GetNotificationProps) => row.content.body === message);
      expect(matches).toHaveLength(1);
      const row: GetNotificationProps = matches[0];
      await expect.poll(() => actor.evaluate(() => window.observedInboxIds)).toContain(String(row.id));
      await expect(link).toHaveAttribute('href', '/calendar?date=' + occurrence);
      await link.click();
      await expect(actor).toHaveURL(baseURL + '/calendar?date=' + occurrence);
      await expect(actor.getByText('2032년 03월 31일', {exact:true})).toBeVisible();
      await expect(actor.locator('.react-calendar__tile--active')).toHaveText('31');
      await expect(actor.getByText(title, {exact:true})).toBeVisible();
      return row.receiverId;
    }));
    expect(new Set(recipients).size).toBe(2);
  } finally {
    try {
      if (scheduleId) await api(page, '/schedules/' + scheduleId, 'DELETE');
    } finally {
      await partner.close();
    }
  }
});

test('나의쀼에서 알림함과 서비스 설정으로 각각 이동한다', async ({page}) => {
  await login(page, 'sky');
  await page.goto('/myvvue');
  const settings = page.getByRole('link', {name:'서비스 설정'});
  const inbox = page.getByRole('link', {name:'내 알림'});
  await expect(settings).toBeVisible();
  const [left, right] = await Promise.all([settings.boundingBox(), inbox.boundingBox()]);
  const center = page.viewportSize()!.width / 2;
  expect(left!.x + left!.width).toBeLessThan(center);
  expect(right!.x).toBeGreaterThan(center);
  expect(Math.abs(left!.y - right!.y)).toBeLessThan(2);
  await settings.click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('switch', {name:'이 기기에서 푸시 알림 받기'})).toBeVisible();
  await page.getByRole('link', {name:'나의쀼로 돌아가기'}).click();
  await expect(page).toHaveURL(/\/myvvue$/);
  await page.getByRole('link', {name:'내 알림'}).click();
  await expect(page).toHaveURL(/\/notification$/);
  await expect(page.getByText('내 알림', {exact:true})).toBeVisible();
  await expect(page.getByRole('switch')).toHaveCount(0);
});

test('반복 일정의 방문 장소와 추억 기본 장소는 회차별로 유지된다', async ({page}) => {
  await login(page, 'sky');
  let title = '월말 데이트 ' + randomUUID().slice(0, 8);
  const original = '서울숲';
  const replacement = '북서울미술관';
  const {scheduleId} = await api(page, '/schedules', 'POST', {
    scheduleName:title, scheduleDate:'2025-01-31', repeatCycle:'MONTHLY',
    plannedStops:[{name:original}, {name:'동네 카페'}]
  });
  async function openVisit(date: string) {
    await page.goto('/calendar?date=' + date);
    await page.getByText(title, {exact:true}).click();
    await expect(page.getByRole('heading', {name:title})).toBeVisible();
  }
  try {
    await openVisit('2025-03-31');
    await expect(page.getByRole('region', {name:'방문 예정 장소'})).toHaveCount(0);
    await expect(page.getByRole('link', {name:'이날 장소 수정'})).toHaveCount(0);
    await page.getByRole('link', {name:'일정 수정'}).click();
    await expect(page).toHaveURL(url=>url.pathname === '/d-day/'+scheduleId+'/edit' && url.searchParams.get('date') === '2025-03-31');
    await expect(page.getByRole('button', {name:'2025-01-31'})).toBeVisible();
    await expect(page.getByRole('button', {name:'매달 반복'})).toBeVisible();
    const scheduleName = page.getByRole('textbox').first();
    await expect(scheduleName).toHaveValue(title);
    title += ' 수정';
    await scheduleName.fill(title);
    await expect(page.getByText('장소는 2025-03-31 일정에만 적용돼요.')).toBeVisible();
    await expect(page.getByRole('button', {name:original + ' 수정', exact:true})).toHaveCount(0);
    await page.getByRole('button', {name:'지도에서 장소 추가'}).click();
    await page.getByLabel('장소 이름').fill(replacement);
    await page.getByRole('button', {name:'이름만 저장'}).click();
    await page.getByRole('button', {name:'저장하기'}).click();
    await expect(page.getByRole('heading', {name:title})).toBeVisible();
    await expect(page.getByText(replacement,{exact:true})).toBeVisible();
    await expect(page.getByRole('link', {name:'이날 장소 수정'})).toHaveCount(0);

    for (const [date, first] of [['2025-03-31', replacement], ['2025-05-31', ''], ['2025-01-31', original]]) {
      await openVisit(date);
      const stops = page.getByRole('region', {name:'방문 예정 장소'}).locator('li strong');
      const expected = date === '2025-01-31' ? [first, '동네 카페'] : first ? [first] : [];
      await expect(stops).toHaveText(expected);
      await page.goto('/memory/create?scheduleId=' + scheduleId + '&scheduleDate=' + date);
      const field = page.getByRole('textbox', {name:'방문 장소 1', exact:true});
      await expect(field).toBeVisible();
      await expect.soft(field, date + ' 추억 기본 장소').toHaveValue(first, {timeout:1500});
      if (expected.length === 2) await expect(page.getByRole('textbox', {name:'방문 장소 2', exact:true})).toHaveValue('동네 카페');
    }
  } finally {
    await api(page, '/schedules/' + scheduleId, 'DELETE');
  }
});
