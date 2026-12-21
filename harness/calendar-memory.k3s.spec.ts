import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {devices, expect, test, type Locator, type Page} from '@playwright/test';
import {api, login} from './k3sAccounts';

test.use({...devices['iPhone 13'], defaultBrowserType: 'chromium', serviceWorkers: 'block'});

function calendarVisit(title: string, date: string) {
  const day = (p: Page) => p.getByRole('textbox', {name:'나의 한마디'});
  const place = (p: Page) => p.getByRole('textbox', {name:'이곳에서의 추억'});

  async function open(p: Page, label: '추억 남기기' | '내 추억 수정') {
    await p.goto('/calendar?date=' + date);
    const row = p.getByRole('button', {name:new RegExp(title)}).locator('..');
    const opposite = label === '추억 남기기' ? '내 추억 수정' : '추억 남기기';
    await expect(row.getByRole('link', {name:label, exact:true})).toBeVisible();
    await expect(row.getByRole('link', {name:opposite, exact:true})).toHaveCount(0);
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
  async function openBlank(p: Page) {
    await open(p, '추억 남기기');
    await expect(p).toHaveURL(/\/memory\/create\?/);
    await expect(day(p)).toHaveValue('');
    await expect(place(p)).toHaveValue('');
    await expect(p.getByLabel('방문 장소 1', {exact:true})).toHaveValue('서울숲');
    expect(new URL(p.url()).searchParams.get('scheduleDate')).toBe(date);
  }
  async function create(p: Page, note: string, rating: number) {
    await openBlank(p);
    await fill(p, note);
    await p.getByLabel(rating + '점', {exact:true}).check();
    await p.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname, '../public/images/icon-192x192.png'));
    return save(p);
  }
  async function checkEditor(p: Page, path: string, note: string, rating: number) {
    await open(p, '내 추억 수정');
    await expect(p).toHaveURL(new URL(path + '/edit', p.url()).href);
    await expect(day(p)).toHaveCount(1);
    await expect(place(p)).toHaveCount(1);
    await expect(day(p)).toHaveValue(note + ' 하루');
    await expect(place(p)).toHaveValue(note + ' 산책');
    await expect(p.getByLabel(rating + '점', {exact:true})).toBeChecked();
    await expect(p.getByRole('button', {name:'이날의 대표 사진 1 삭제'})).toBeVisible();
  }
  return {create, openBlank, checkEditor, fill, save};
}

test('달력에서 같은 날의 추억을 두 사람이 작성하고 각자 기록만 수정한다', async ({page, browser, baseURL}) => {
  const peer = await browser.newPage({...devices['iPhone 13'], baseURL, serviceWorkers:'block'});
  const title = '달력 추억 ' + randomUUID().slice(0, 8);
  const date = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  const {create, checkEditor, fill, save} = calendarVisit(title, date);
  let memoryPath: string | undefined;
  let scheduleId: number | undefined;
  try {
    await login(page, 'sky');
    await login(peer, 'sea');
    expect((await api(page, '/users', 'GET')).id).not.toBe((await api(peer, '/users', 'GET')).id);
    scheduleId = (await api(page, '/schedules', 'POST', {
      scheduleName:title, scheduleDate:date, repeatCycle:'NONREPEAT', plannedStops:[{name:'서울숲'}],
    })).scheduleId;
    const path = await create(page, '첫 기록', 4);
    memoryPath = path;
    const original = await api(page, path, 'GET');
    await checkEditor(page, path, '첫 기록', 4);
    await peer.goto('/calendar?date=' + date);
    const visit = peer.getByRole('button', {name:new RegExp(title)}).locator('..');
    await visit.getByRole('link', {name:'추억 보기', exact:true}).tap();
    await expect(peer).toHaveURL(new URL(path, peer.url()).href);
    await expect(peer.getByRole('link', {name:'내 추억 수정'})).toHaveCount(0);
    await peer.getByRole('link', {name:'추억 남기기', exact:true}).tap();
    await expect(peer).toHaveURL(/\/memory\/create\?/);
    expect(new URL(peer.url()).searchParams.get('scheduleDate')).toBe(date);
    expect(new URL(peer.url()).searchParams.get('scheduleId')).toBe(String(scheduleId));
    await expect(peer.getByLabel('나의 한마디')).toHaveValue('');
    await expect(peer.getByLabel('이곳에서의 추억')).toHaveValue('');
    await fill(peer, '두 번째 기록');
    await peer.getByLabel('5점', {exact:true}).check();
    await peer.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname, '../public/images/icon-192x192.png'));
    expect(await save(peer)).toBe(path);
    await expect(peer.getByRole('link', {name:'내 추억 수정'})).toBeVisible();
    await expect(peer.getByRole('link', {name:'추억 남기기'})).toHaveCount(0);

    await checkEditor(peer, path, '두 번째 기록', 5);
    await fill(peer, '두 번째 수정');
    expect(await save(peer)).toBe(path);
    const updated = await api(page, path, 'GET');
    expect(updated.userMemories).toContainEqual(original.userMemories[0]);
    expect(updated.placeMemories.flatMap((row: {comments:unknown[]}) => row.comments))
      .toContainEqual(original.placeMemories[0].comments[0]);
    await checkEditor(page, path, '첫 기록', 4);
    await fill(page, '첫 수정');
    expect(await save(page)).toBe(path);

    await checkEditor(peer, path, '두 번째 수정', 5);
    await checkEditor(page, path, '첫 수정', 4);
  } finally {
    try {
      if (memoryPath) await api(page, memoryPath, 'DELETE');
      if (scheduleId) await api(page, '/schedules/' + scheduleId, 'DELETE');
    } finally {
      await peer.context().close();
    }
  }
});

test('반복 일정의 추억 버튼과 편집 내용은 작성자와 회차별로 구분된다', async ({page, browser, baseURL}) => {
  const peer = await browser.newPage({...devices['iPhone 13'], baseURL, serviceWorkers:'block'});
  const title = '회차별 추억 ' + randomUUID().slice(0, 8);
  const firstDate = '2025-01-15';
  const nextDate = '2025-02-15';
  const first = calendarVisit(title, firstDate);
  const next = calendarVisit(title, nextDate);
  const created: [Page,string][] = [];
  let scheduleId: number | undefined;
  try {
    await login(page, 'sky');
    await login(peer, 'sea');
    scheduleId = (await api(page, '/schedules', 'POST', {
      scheduleName:title, scheduleDate:firstDate, repeatCycle:'MONTHLY', plannedStops:[{name:'서울숲'}],
    })).scheduleId;
    await api(page, '/schedules/' + scheduleId + '/visits/' + nextDate, 'PUT', {
      plannedStops:[{name:'서울숲'}],
    });
    const firstPath = await first.create(page, '첫 회차', 4);
    created.push([page,firstPath]);
    const nextPath = await next.create(peer, '다음 회차', 5);
    created.push([peer,nextPath]);
    expect(firstPath).not.toBe(nextPath);
    const secondRecord = () => api(peer, nextPath, 'GET');
    const before = await secondRecord();
    expect(before.scheduleInfo.date).toBe(nextDate);

    // Each account sees a blank form on the occurrence authored only by its partner.
    await first.openBlank(peer);
    await next.openBlank(page);
    await next.checkEditor(peer, nextPath, '다음 회차', 5);
    await first.checkEditor(page, firstPath, '첫 회차', 4);
    await first.fill(page, '첫 회차 수정');
    expect(await first.save(page)).toBe(firstPath);
    await first.checkEditor(page, firstPath, '첫 회차 수정', 4);

    await next.checkEditor(peer, nextPath, '다음 회차', 5);
    expect(await secondRecord()).toEqual(before);
  } finally {
    try {
      for (const [owner,path] of created) await api(owner, path, 'DELETE');
      if (scheduleId) await api(page, '/schedules/' + scheduleId, 'DELETE');
    } finally {
      await peer.context().close();
    }
  }
});

test('사진 없이 소감 또는 장소 기록을 남기고 앨범과 지도에서 다시 연다', async ({page}) => {
  const run = randomUUID().slice(0, 8);
  const date = '2026-01-10';
  const place = '사진 없는 산책길 ' + run;
  const ids: number[] = [];
  await login(page, 'sky');
  try {
    for (const kind of ['소감', '장소']) {
      const title = kind + ' 기록 ' + run;
      const note = title + '에서 나눈 이야기';
      const id = (await api(page, '/schedules', 'POST', {scheduleName:title, scheduleDate:date,
        repeatCycle:'NONREPEAT', plannedStops:[{name:place, lat:37.544, lng:127.037}]})).scheduleId;
      ids.push(id);
      await page.goto('/memory/create?scheduleId=' + id + '&scheduleDate=' + date);
      await expect(page.getByLabel('방문 장소 1', {exact:true})).toHaveValue(place);
      const save = page.getByRole('button', {name:'저장하기', exact:true});
      await save.tap();
      await expect(page.getByText('한 줄 소감이나 장소별 기록을 남겨 주세요.')).toBeVisible();
      const empty = {scheduleId:id, scheduleName:title, scheduleDate:date, pictureId:null, comment:'  ',
        placeMemories:[{place:{place_name:place}, comment:' ', rating:-1, pictureIds:[]}]};
      await expect(api(page, '/memory', 'POST', empty)).rejects.toThrow('HTTP 400');
      await page.getByRole('textbox', {name:kind === '소감' ? '나의 한마디' : '이곳에서의 추억'}).fill(note);
      await save.tap();
      await expect(page).toHaveURL(/\/memory\/\d+$/);
      const path = new URL(page.url()).pathname;
      const record = await api(page, path, 'GET');
      expect(record.userMemories[0].picture).toBeNull();
      expect(record.placeMemories).toHaveLength(kind === '소감' ? 0 : 1);
      await page.goto('/myvvue');
      const card = page.locator('a[href="' + path + '"]');
      await expect.poll(async () => {
        if (await card.count()) return true;
        await page.locator('.vvue-scroll').last().evaluate(el => el.scrollTop = el.scrollHeight);
        return false;
      }).toBe(true);
      await expect(card).toContainText(note);
      await expect(card.locator('img')).toHaveCount(0);
      await card.click();
      await expect(page).toHaveURL(new RegExp(path + '$'));
      if (kind === '장소') {
        await page.goto('/memory-map');
        await page.getByRole('searchbox').fill(place);
        const pin = page.getByRole('button', {name:place + ' 추억 열기', exact:true});
        await expect(pin).toBeVisible();
        await expect(pin.locator('img')).toHaveCount(0);
        await pin.click();
        await expect(page.getByText(note, {exact:true})).toBeVisible();
      }
    }
  } finally {
    for (const id of ids) await api(page, '/schedules/' + id, 'DELETE');
  }
});

test('당일 반복 일정은 달력과 상세에서 같은 회차에 추억을 남긴다', async ({page}) => {
  const date = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul'}).format(new Date());
  const start = (Number(date.slice(0, 4)) - (date.endsWith('02-29') ? 4 : 1)) + date.slice(4);
  const title = '당일 회차 ' + randomUUID().slice(0, 8);
  await login(page, 'sky');
  const {scheduleId} = await api(page, '/schedules', 'POST', {
    scheduleName:title, scheduleDate:start, repeatCycle:'YEARLY',
  });
  let memoryPath: string | undefined;
  try {
    await page.goto('/calendar?date=' + date);
    const schedule = page.getByRole('button', {name:new RegExp(title)});
    const cardLink = schedule.locator('..').getByRole('link', {name:'추억 남기기'});
    await expect(cardLink).toBeVisible();
    const href = await cardLink.getAttribute('href');
    await schedule.tap();
    await expect(page).toHaveURL(url => url.pathname === `/d-day/${scheduleId}` && url.searchParams.get('date') === date);
    const detailLink = page.getByRole('link', {name:'추억 남기기'});
    await expect(detailLink).toHaveAttribute('href', href!);
    await detailLink.tap();
    await expect(page).toHaveURL(url => url.pathname === '/memory/create' && url.searchParams.get('scheduleDate') === date);
    await page.getByRole('textbox', {name:'나의 한마디'}).fill(title);
    await page.getByRole('button', {name:'저장하기'}).tap();
    await expect(page).toHaveURL(/\/memory\/\d+$/);
    memoryPath = new URL(page.url()).pathname;
    expect((await api(page, memoryPath, 'GET')).scheduleInfo.date).toBe(date);
    await page.goto('/calendar?date=' + date);
    await expect(schedule.locator('..').getByRole('link', {name:'추억 보기'})).toHaveAttribute('href', memoryPath);
    await page.goto('/d-day/' + scheduleId + '?date=' + start);
    await expect(page.getByRole('link', {name:'추억 남기기'})).toBeVisible();
  } finally {
    if (memoryPath) await api(page, memoryPath, 'DELETE');
    await api(page, '/schedules/' + scheduleId, 'DELETE');
  }
});

async function renderedPhotoDigest(locator: Locator) {
  return locator.evaluate(async node => {
    const image = node as HTMLImageElement;
    await image.decode();
    const bytes = await (await fetch(image.currentSrc)).arrayBuffer();
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).join(',');
  });
}

test('대표 사진을 넣었다 빼도 기록이 유지되고 앨범과 지도 핀이 함께 바뀐다', async ({page}) => {
  const run = randomUUID().slice(0, 8);
  const title = '대표 사진 수정 ' + run;
  const place = '산책길 ' + run;
  const date = '2026-01-10';
  const {fill, save} = calendarVisit(title, date);
  await login(page, 'sky');
  const {scheduleId} = await api(page, '/schedules', 'POST', {scheduleName:title, scheduleDate:date,
    repeatCycle:'NONREPEAT', plannedStops:[{name:place, lat:37.544, lng:127.037}]});
  let path: string | undefined;
  try {
    await page.goto('/memory/create?scheduleId=' + scheduleId + '&scheduleDate=' + date);
    await expect(page.getByLabel('방문 장소 1', {exact:true})).toHaveValue(place);
    await fill(page, run);
    await page.getByLabel('4점', {exact:true}).check();
    path = await save(page);
    const original = await api(page, path, 'GET');
    expect(original.userMemories[0]).toMatchObject({comment:run + ' 하루', picture:null});
    expect(original.placeMemories).toHaveLength(1);
    expect(original.placeMemories[0]).toMatchObject({place:{placeName:place},
      comments:[{comment:run + ' 산책', rating:4, pictures:[]}]});

    for (const phase of ['처음', '추가', '삭제']) {
      if (phase !== '처음') {
        await page.goto(path);
        await page.getByRole('link', {name:'내 추억 수정'}).tap();
        if (phase === '추가') {
          await page.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname, '../public/images/icon-192x192.png'));
        } else {
          await page.getByRole('button', {name:'이날의 대표 사진 1 삭제'}).tap();
        }
        expect(await save(page)).toBe(path);
      }
      const current = await api(page, path, 'GET');
      const picture = current.userMemories[0].picture;
      expect(current).toEqual({...original, userMemories:[{...original.userMemories[0], picture}]});
      if (phase === '추가') expect(picture?.id).toBeGreaterThan(0);
      else expect(picture).toBeNull();

      await page.goto('/myvvue');
      const card = page.locator('a[href="' + path + '"]');
      await expect.poll(async () => {
        if (await card.count()) return true;
        await page.locator('.vvue-scroll').last().evaluate(el => el.scrollTop = el.scrollHeight);
        return false;
      }, {timeout:15_000}).toBe(true);
      let albumDigest: string | undefined;
      if (picture) {
        await expect(card.getByRole('img', {name:title})).toBeVisible();
        albumDigest = await renderedPhotoDigest(card.locator('img'));
      } else {
        await expect(card).toContainText(run + ' 하루');
        await expect(card.locator('img')).toHaveCount(0);
      }
      await page.goto('/memory-map');
      await page.getByRole('searchbox').fill(place);
      const pin = page.getByRole('button', {name:place + ' 추억 열기', exact:true});
      await expect(pin).toBeVisible();
      if (picture) {
        await expect(pin.locator('img')).toBeVisible();
        expect(await renderedPhotoDigest(pin.locator('img'))).toBe(albumDigest);
      } else {
        await expect(pin).toHaveText(place.slice(0, 1));
        await expect(pin.locator('img')).toHaveCount(0);
      }
      await pin.tap();
      await expect(page.getByRole('dialog').getByText(run + ' 산책', {exact:true})).toBeVisible();
    }
  } finally {
    try {
      if (path) await api(page, path, 'DELETE');
    } finally {
      await api(page, '/schedules/' + scheduleId, 'DELETE');
    }
  }
});

test('잠긴 회차는 달력과 일정 상세에서 한마디를 먼저 검사하고 초안과 사진을 유지한다', async ({page, browser, baseURL}) => {
  const peer = await browser.newPage({...devices['iPhone 13'], baseURL, serviceWorkers:'block'});
  const title = '잠금 ' + randomUUID().slice(0, 8);
  const date = '2025-04-16';
  const other = '2025-05-16';
  const {openBlank, fill, save} = calendarVisit(title, date);
  const note = (p:Page) => p.getByRole('textbox', {name:'나의 한마디'});
  const place = peer.getByRole('textbox', {name:'이곳에서의 추억'});
  const submit = peer.getByRole('button', {name:'저장하기', exact:true});
  const hint = peer.getByText('둘 다 쓰고 열어보려면 나의 한마디가 필요해요.');
  const photo = peer.getByRole('button', {name:'이날의 대표 사진 1 삭제'});
  const paths:string[] = [];
  let id:number | undefined;
  try {
    await login(page, 'sky');
    await login(peer, 'sea');
    expect((await api(page, '/users', 'GET')).id).not.toBe((await api(peer, '/users', 'GET')).id);
    const plannedStops = [{name:'서울숲'}];
    id = (await api(page, '/schedules', 'POST', {
      scheduleName:title, scheduleDate:date, repeatCycle:'MONTHLY', plannedStops,
    })).scheduleId;
    await api(page, '/schedules/'+id+'/visits/'+other, 'PUT', {plannedStops});
    await openBlank(page);
    await page.getByRole('switch', {name:'둘 다 쓰고 열어보기'}).check();
    await fill(page, '첫 기록');
    const path = await save(page);
    paths.push(path);
    await openBlank(peer);
    await expect(hint).toBeVisible();
    const writes:string[] = [];
    peer.on('request', req => {
      if (req.method() === 'POST' && /\/back\/api\/(memory|pictures)/.test(req.url())) writes.push(req.url());
    });
    await place.fill('두 번째 산책');
    await peer.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname,'../public/images/icon-192x192.png'));
    await expect(photo).toBeVisible();
    await submit.tap();
    await expect(peer.getByText('함께 읽을 한마디를 남겨 주세요.')).toBeVisible();
    await expect(peer.getByText('이 기기에 임시저장했어요.')).toBeVisible();
    await peer.goto('/d-day/'+id+'?date='+date);
    await peer.getByRole('link', {name:/이어서 쓰기|추억 남기기/}).tap();
    await expect(hint).toBeVisible();
    await expect(place).toHaveValue('두 번째 산책');
    await note(peer).fill('   ');
    await submit.tap();
    await expect(peer.getByText('함께 읽을 한마디를 남겨 주세요.')).toBeVisible();
    await expect(photo).toBeVisible();
    await expect(place).toHaveValue('두 번째 산책');
    const locked = await api(peer, path, 'GET');
    expect(locked.letterSender).toBeTruthy();
    expect(locked.userMemories).toEqual([]);
    expect(locked.placeMemories).toEqual([]);
    expect(writes).toEqual([]);

    const ordinary = calendarVisit(title, other);
    await ordinary.openBlank(page);
    await page.getByRole('textbox', {name:'이곳에서의 추억'}).fill('다른 회차');
    paths.push(await ordinary.save(page));
    await ordinary.openBlank(peer);
    await expect(hint).toHaveCount(0);
    await place.fill('장소만 저장');
    expect(await ordinary.save(peer)).toBe(paths[1]);
    expect((await api(peer, path, 'GET')).letterSender).toBeTruthy();

    await peer.goto('/d-day/'+id+'?date='+date);
    await peer.getByRole('link', {name:'이어서 쓰기'}).tap();
    await expect(photo).toBeVisible();
    await note(peer).fill('두 번째 하루');
    expect(await save(peer)).toBe(path);
    expect(writes.filter(url => url.includes('/pictures/upload/'))).toHaveLength(1);
    expect((await api(page, path, 'GET')).userMemories.find(
      (entry:{comment:string}) => entry.comment === '두 번째 하루').picture.id).toBeGreaterThan(0);
    for (const p of [page,peer]) {
      await p.goto(path);
      for (const text of ['첫 기록 하루','두 번째 하루','첫 기록 산책','두 번째 산책']) {
        await expect(p.getByText(text, {exact:true})).toBeVisible();
      }
    }
    for (const [p, own] of [[page,'첫 기록'],[peer,'두 번째']] as const) {
      await p.goto('/calendar?date='+date);
      await p.getByRole('button', {name:new RegExp(title)}).locator('..').getByRole('link',{name:'내 추억 수정'}).tap();
      await expect(note(p)).toHaveValue(own+' 하루');
      await note(p).fill(own+' 수정');
      expect(await save(p)).toBe(path);
    }
    for (const p of [page,peer]) {
      const opened = await api(p, path, 'GET');
      expect(opened.userMemories.map((m:{comment:string})=>m.comment).sort()).toEqual(['두 번째 수정','첫 기록 수정']);
    }
  } finally {
    try {
      for (const path of paths) await api(page, path, 'DELETE');
      if (id) await api(page, '/schedules/'+id, 'DELETE');
    } finally { await peer.context().close(); }
  }
});
