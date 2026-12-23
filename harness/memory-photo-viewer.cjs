// VVUE_BASE_URL=http://127.0.0.1:32239 node harness/memory-photo-viewer.cjs
const {chromium, devices, expect} = require('@playwright/test');

async function main() {
  const baseURL = process.env.VVUE_BASE_URL;
  if (!['localhost','127.0.0.1'].includes(new URL(baseURL).hostname)) throw Error('Local Next server required');
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({...devices['iPhone 13'], baseURL, serviceWorkers:'block'});
    const user = {id:1, nickname:'하늘'};
    const photo = id => ({id, url:'/back/api/pictures/content/'+id});
    const requests = {};
    const memory = {id:71, scheduleInfo:{id:33, name:'산책', date:'2025-02-15'},
      userMemories:[{id:11, user, comment:'첫 기록', picture:photo(1)}],
      placeMemories:[{place:{id:'7',placeName:'서울숲'}, pictures:[photo(2),photo(3)], comments:[]},
        {place:{id:'8',placeName:'산책길'}, pictures:[], comments:[{id:15, user, comment:'산책\n'.repeat(70)}]},
        {place:{id:'9',placeName:'카페'}, pictures:[photo(4)], comments:[]}]};
    await page.route('**/api/auth/session', r => r.fulfill({json:{user:{name:'QA'}, expires:'2099-01-01'}}));
    await page.route('**/back/api/**', r => {
      const path = new URL(r.request().url()).pathname.slice('/back/api'.length);
      if (path.startsWith('/pictures/content/')) {
        const id = path.split('/').pop();
        requests[id] = (requests[id] || 0) + 1;
        if (r.request().headers().authorization === 'blocked') return r.fulfill({status:404});
        const width = path.endsWith('/2') ? 400 : 1200;
        return r.fulfill({contentType:'image/svg+xml', body:
          `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="800"><rect width="100%" height="100%" fill="#3877aa"/></svg>`});
      }
      const data = {'/landing/stage':{stage:'complete'}, '/users':user, '/memory/71':memory};
      return r.fulfill({json:data[path] ?? {}});
    });
    await page.goto('/memory/71');
    const button = name => page.getByRole('button',{name,exact:true});
    const dialog = page.getByRole('dialog',{name:'사진 크게 보기'});
    const image = dialog.locator('img');
    const width = async () => (await image.boundingBox()).width;
    const cover = button('하늘의 대표 사진 크게 보기');
    const thumbnail = cover.locator('img');
    await expect(thumbnail).toBeVisible();
    const thumbnailUrl = await thumbnail.getAttribute('src');
    await cover.focus();
    await cover.press('Enter');
    await expect(image).toHaveCSS('object-fit','contain');
    await expect(image).toBeVisible();
    await expect(image).toHaveAttribute('src', thumbnailUrl);
    expect(requests[1]).toBe(1);
    const original = await width();
    expect(original).toBe(page.viewportSize().width);
    await button('확대').tap();
    await expect.poll(width).toBeGreaterThan(original);
    await button('화면에 맞추기').tap();
    await expect.poll(width).toBe(original);
    const client = await page.context().newCDPSession(page);
    const touch = (type,...xs) => client.send('Input.dispatchTouchEvent',{
      type, touchPoints:xs.map((x,id)=>({x,y:400,id}))});
    await touch('touchStart',150,240);
    await touch('touchMove',120,270);
    await touch('touchMove',80,310);
    await touch('touchEnd');
    await expect.poll(width).toBeGreaterThan(original*1.5);
    // Start a separate drag outside the double-tap interval.
    await page.waitForTimeout(250);
    const left = (await image.boundingBox()).x;
    await touch('touchStart',150);
    await touch('touchMove',220);
    await touch('touchEnd');
    await expect.poll(async ()=>(await image.boundingBox()).x).toBeGreaterThan(left);
    await button('사진 닫기').tap();
    await expect(dialog).toHaveCount(0);
    await expect(cover).toBeFocused();
    const current = page.locator('.slide.selected button').first();
    await current.tap();
    await expect(image).toHaveAttribute('alt','서울숲 사진 1');
    await expect(image).toBeVisible();
    const portraitWidth = await width();
    expect(portraitWidth).toBeLessThan(original);
    await button('확대').tap();
    await expect.poll(width).toBeGreaterThan(portraitWidth);
    await button('다음 사진').tap();
    await expect(image).toHaveAttribute('alt','서울숲 사진 2');
    await expect.poll(width).toBe(original);
    await button('이전 사진').tap();
    await expect(image).toHaveAttribute('alt','서울숲 사진 1');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    const bounds = await current.boundingBox();
    const swipe = (type, x) => client.send('Input.dispatchTouchEvent', {type,
      touchPoints:x ? [{x,y:bounds.y + bounds.height/2}] : []});
    await swipe('touchStart',300);
    await swipe('touchMove',220);
    await swipe('touchMove',60);
    await swipe('touchEnd');
    await expect(dialog).toHaveCount(0);
    await expect(current).toHaveAttribute('aria-label','서울숲 사진 2 크게 보기');
    await page.getByRole('button',{name:'서울숲 사진 2 크게 보기'}).last().tap();
    await expect(image).toHaveAttribute('alt','서울숲 사진 2');
    await expect(image).toBeVisible();
    expect(requests).toEqual({1:1,2:1,3:1});
    await button('사진 닫기').tap();
    await page.getByRole('heading',{name:/카페/}).scrollIntoViewIfNeeded();
    await expect.poll(()=>requests[4]).toBe(1);
    await page.evaluate(()=>localStorage.setItem('accessToken','new-account'));
    await cover.tap();
    await expect(image).toBeVisible();
    expect(requests[1]).toBe(2);
    await expect(image).not.toHaveAttribute('src',thumbnailUrl);
    await page.evaluate(() => {
      localStorage.setItem('accessToken', 'blocked');
      window.dispatchEvent(new StorageEvent('storage', {key:'accessToken', newValue:'blocked'}));
    });
    await expect(dialog.getByText('사진을 불러올 수 없어요.')).toBeVisible();
    await expect(image).toHaveCount(0);
    await expect(thumbnail).toHaveCount(0);
    await expect.poll(()=>page.evaluate(url=>fetch(url).then(()=>false,()=>true),thumbnailUrl)).toBe(true);
    console.log('PASS 중복 다운로드 방지, 지연 로딩, 세션 격리, 거부 시 이전 사진 URL 해제');
    console.log('PASS 대표 사진, 터치 확대와 이동, 장소 사진 전환 및 배율 초기화, 닫기');
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error); process.exitCode=1;});
