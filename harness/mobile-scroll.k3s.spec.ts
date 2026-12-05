import {expect, test, type Locator, type Page} from '@playwright/test';
import {api, login} from './k3sAccounts';

test.use({serviceWorkers:'block', isMobile:true, hasTouch:true, viewport:{width:375,height:667}});

async function swipeUp(page: Page, x: number, y: number, stepSize = 15) {
  const session = await page.context().newCDPSession(page);
  const point = (top: number) => [{x, y:top, radiusX:4, radiusY:4}];
  try {
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(y)});
    for (let step = 1; step <= 8; step++) {
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(y - step * stepSize)});
      await page.waitForTimeout(20);
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  } finally {
    await page.waitForTimeout(240);
    await session.detach();
  }
}

async function reachable(target: Locator) {
  return target.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2);
    return rect.top >= 0 && rect.bottom <= (window.visualViewport?.height ?? innerHeight) && !!hit && el.contains(hit);
  });
}

test('KAN-8 프로필 입력 중 하단으로 스와이프하고 별점 위에서도 스크롤한다',async({page})=>{
  await login(page,'sky');
  await page.goto('/user/profile');
  const nickname = page.getByRole('textbox');
  await nickname.focus();
  // Model a keyboard that reduces the visual viewport but retains the layout viewport.
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', {configurable:true, get:() => 370});
    viewport.dispatchEvent(new Event('resize'));
  });
  const start = page.getByRole('button',{name:'시작하기'});
  const date = page.getByRole('button',{name:/\d{4}-\d{2}-\d{2}/});
  await expect(start).not.toBeInViewport({ratio:1});
  for (let i=0; i<6 && !await reachable(start); i++) await swipeUp(page,185,290);
  await expect.poll(()=>reachable(start)).toBe(true);
  await expect.poll(()=>reachable(date)).toBe(true);
  await expect(nickname).toBeFocused();
  await start.tap();
  await expect(page.getByText('모든 정보를 입력해 주세요!')).toBeVisible();
  // A device that already has a compact layout must also allow native touch scrolling.
  await page.setViewportSize({width:360,height:520});
  await page.goto('/user/profile');
  await nickname.focus();
  for (let i=0; i<6 && !await reachable(start); i++) await swipeUp(page,180,420);
  await expect.poll(()=>reachable(start)).toBe(true);
  await expect.poll(()=>reachable(date)).toBe(true);
  await page.setViewportSize({width:375,height:667});
  const day = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
  const {scheduleId} = await api(page,'/schedules','POST',{scheduleName:'KAN-8 스크롤 검증',scheduleDate:day,repeatCycle:'NONREPEAT'});
  try {
    await page.goto('/memory/create?scheduleId='+scheduleId+'&scheduleDate='+day);
    const half = page.getByRole('radio',{name:'3.5점',exact:true});
    await half.tap();
    await expect(half).toBeChecked();
    const icon = page.getByRole('radio',{name:'2점',exact:true});
    const box = await icon.boundingBox();
    if (!box) throw Error('별점 영역의 위치를 확인할 수 없습니다.');
    const bottom = page.getByRole('textbox').last();
    const before = (await bottom.boundingBox())!.y;
    await swipeUp(page,box.x+box.width/2,box.y+box.height/2);
    await expect.poll(async()=> (await bottom.boundingBox())!.y).toBeLessThan(before-50);
    await expect(half).toBeChecked();
    for(let i=0; i<6 && !await reachable(bottom); i++) await swipeUp(page,55,480);
    await expect.poll(()=>reachable(bottom)).toBe(true);
    await expect.poll(()=>reachable(page.getByRole('button',{name:'저장하기',exact:true}))).toBe(true);
  } finally {
    await api(page,'/schedules/'+scheduleId,'DELETE');
  }
});

test('KAN-8 닉네임 편집 중 키보드를 유지한 가로 회전', async ({page}) => {
  await login(page,'sky');
  const nickname = page.getByRole('textbox');
  const birthday = page.getByRole('button',{name:/\d{4}-\d{2}-\d{2}/});
  const start = page.getByRole('button',{name:'시작하기'});

  // Exercise both keyboard policies: resize only the visual viewport, or the entire layout.
  for (const visualOnly of [true,false]) {
    await page.setViewportSize({width:375,height:667});
    await page.goto('/user/profile');
    await nickname.fill('가로 회전 테스트');
    if (visualOnly) {
      await page.evaluate(() => {
        const viewport = window.visualViewport!;
        Object.defineProperty(viewport,'height',{
          configurable:true, get:() => matchMedia('(orientation: landscape)').matches ? 180 : 390,
        });
        viewport.dispatchEvent(new Event('resize'));
      });
    } else {
      await page.setViewportSize({width:375,height:420});
    }
    await page.setViewportSize({width:667,height:visualOnly ? 375 : 180});
    await expect(nickname).toBeFocused();
    const visibleHeight = await page.evaluate(()=>visualViewport!.height);
    expect(visibleHeight).toBe(180);

    for (const control of [birthday,start]) {
      // Short swipes also allow the date row to be reached before the bottom button.
      for (let i=0; i<20 && !await reachable(control); i++) {
        const rect = await control.boundingBox();
        const down = rect && rect.y < 0;
        await swipeUp(page,325,down ? 45 : 155,down ? -5 : 5);
      }
      expect(await reachable(control)).toBe(true);
      await expect(nickname).toBeFocused();
      await expect(nickname).toHaveValue('가로 회전 테스트');
    }
    await start.tap();
    await expect(page.getByText('모든 정보를 입력해 주세요!')).toBeVisible();
  }
});

test('낮은 달력에서 빈 날짜의 일정 추가와 목록 끝까지 터치로 도달한다', async ({page}) => {
  await page.setViewportSize({width:360,height:520});
  await login(page, 'sky');
  const date = '2032-03-14';
  const daily = '**/calendar-daily?*';
  await page.route(daily, route => route.fulfill({json:{schedules:[]}}));
  await page.goto('/calendar?date=' + date);
  async function swipeTo(control: Locator) {
    await control.waitFor();
    for (let i=0; i<12 && !await reachable(control); i++) await swipeUp(page,110,380);
    await expect.poll(() => reachable(control)).toBe(true);
  }
  const add = page.getByRole('link',{name:'일정 추가',exact:true});
  await swipeTo(add);
  await add.tap();
  await expect(page).toHaveURL('/d-day/create?date=' + date);
  await page.unroute(daily);
  const schedules = Array.from({length:9}, (_,index) => ({scheduleResDto:{
    id:index+1, curDate:date, scheduleDate:date, scheduleName:'터치 일정 '+index,
    dateType:'NORMAL', repeatCycle:'NONREPEAT', plannedStops:[]
  }}));
  await page.route(daily, route => route.fulfill({json:{schedules}}));
  await page.goto('/calendar?date=' + date);
  await swipeTo(page.getByText('터치 일정 8',{exact:true}));
});
