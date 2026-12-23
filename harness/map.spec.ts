import {test, expect} from '@playwright/test';
test.use({hasTouch:true, isMobile:true});
async function touchSwipe(page:import('@playwright/test').Page) {
  const touch = await page.context().newCDPSession(page);
  return async function swipe(x:number, y:number, dy:number) {
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for (let step = 1; step <= 8; step++) {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+dy*step/8}]});
    }
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
}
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

test('장소 패널이 화면 하단 전체 너비를 쓰고 본문 스크롤과 닫기 제스처를 구분한다', async ({page}) => {
  await page.goto(story('two-visits'));
  const trigger = page.getByRole('list', {name:'최근 방문순 장소'}).getByRole('button').first();
  const dialog = page.getByRole('dialog');
  const swipe=await touchSwipe(page);
  for (const width of [320,390,430]) {
    await page.setViewportSize({width,height:740});
    await trigger.click();
    const panel = dialog.locator(':scope > div');
    const bounds = (await panel.boundingBox())!;
    expect(bounds.x).toBe(0);
    expect(bounds.width).toBe(width);
    expect(bounds.y + bounds.height).toBeCloseTo(740,0);
    const body = panel.locator(':scope > div');
    const review = (await body.getByText('하늘의 2025-05-11 후기').boundingBox())!;
    await swipe(review.x + 10, review.y + 10, -140);
    await expect.poll(() => body.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    const grip = (await dialog.getByRole('button',{name:'장소 추억 닫기'}).boundingBox())!;
    await swipe(width/2, grip.y + 16, 20);
    await expect(dialog).toBeVisible();
    await swipe(width/2, grip.y + 16, 110);
    await expect(dialog).toHaveCount(0);
  }
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('기간과 한마디로 방문을 좁히고 잠긴 기록은 검색과 사진에서 제외한다',async ({page})=>{
  await page.goto(story('mixed'));
  const rows=page.getByRole('list').getByRole('button');
  await expect(rows.first()).toContainText('카페');
  await page.getByLabel('장소 정렬').selectOption('count');
  await expect(rows.first()).toContainText('서울숲');
  await expect(rows.first()).toContainText('2번 방문');
  await expect(rows.last().locator('img')).toHaveCount(0);
  await page.getByRole('searchbox').fill('03-01 후기');
  await expect(rows).toHaveCount(0);
  await page.getByRole('searchbox').fill('바다의');
  await expect(rows).toHaveCount(2);
  await page.getByLabel('방문 기간').selectOption('2025-04');
  await expect(rows).toHaveCount(1);
  await rows.click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('article').locator('time')).toHaveText('2025-04-01');
});

test('지도 크기를 유지하고 손잡이를 따라 이동한 뒤 최소화와 복원을 한다',async ({page})=>{
  await page.goto(story('panel'));
  const handle=page.getByRole('button',{name:/장소 목록/});
  const map=page.getByTestId('map-viewport');
  const top=async ()=>(await handle.boundingBox())!.y;
  await expect(handle).toBeVisible();
  const initial=await top();
  const frame=(await map.boundingBox())!;
  expect(frame.height).toBe(600);
  await page.mouse.move(150,initial+20);
  await page.mouse.down();
  await page.mouse.move(150,initial-73,{steps:5});
  expect(await top()).toBeCloseTo(initial-93,0);
  await page.mouse.up();
  await expect.poll(top).toBeCloseTo(initial-93,0);
  expect(await map.boundingBox()).toEqual(frame);
  await handle.tap();
  await expect(handle).toHaveAttribute('aria-expanded','false');
  await expect.poll(top).toBeCloseTo(frame.y+556,0);
  await expect(page.getByRole('list')).toBeHidden();
  await handle.tap();
  await expect.poll(top).toBeCloseTo(initial-93,0);
  await expect(page.getByRole('list')).toBeVisible();
  const list=page.getByRole('list');
  await list.evaluate(el=>{el.parentElement!.scrollTop=180});
  expect(await list.evaluate(el=>el.parentElement!.scrollTop)).toBe(180);
  expect(await top()).toBeCloseTo(initial-93,0);
  await page.mouse.move(150,await top()+20);
  await page.mouse.down();
  await page.mouse.move(150,frame.y+590,{steps:8});
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-expanded','false');
  expect(await map.boundingBox()).toEqual(frame);
});

test('터치로 최소화한 목록을 다시 끌어 올리고 목록만 스크롤한다', async ({page})=>{
  await page.goto(story('panel'));
  const swipe=await touchSwipe(page);
  const grip=page.getByRole('button',{name:/장소 목록/});
  const list=page.getByRole('list');
  for(const width of [320,390,430]){
    await page.setViewportSize({width,height:740});
    await grip.tap();
    await expect(grip).toHaveAttribute('aria-expanded','false');
    const frame=(await page.getByTestId('map-viewport').boundingBox())!;
    const top=async ()=>(await grip.boundingBox())!.y;
    await expect.poll(top).toBeCloseTo(frame.y+556,0);
    await swipe(width/2,frame.y+576,-300);
    await expect.poll(top).toBeCloseTo(frame.y+256,0);
    await expect(list).toBeVisible();
    await list.evaluate(el=>{el.parentElement!.scrollTop=0});
    await swipe(width/2,frame.y+490,-110);
    await expect.poll(()=>list.evaluate(el=>el.parentElement!.scrollTop)).toBeGreaterThan(0);
    expect(await top()).toBeCloseTo(frame.y+256,0);
  }
});
