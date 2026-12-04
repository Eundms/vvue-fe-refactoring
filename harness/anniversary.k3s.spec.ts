import {test, expect} from '@playwright/test';
import {api,login} from './k3sAccounts';
import {randomUUID} from 'node:crypto';

async function upload(page: import('@playwright/test').Page) {
  return page.evaluate(async()=>{
      const data=new FormData();
      data.append('picture',await (await fetch('/images/icon-192x192.png')).blob(),'anniversary.png');
      data.append('meta',new Blob([JSON.stringify({usedFor:'MARRIED_RELATED'})],{type:'application/json'}));
      const res=await fetch('/back/api/pictures/upload/single',{method:'POST',headers:{Authorization:localStorage.accessToken},body:data});
      if (!res.ok) throw Error('사진 업로드 '+res.status);
      return (await res.json()).pictureId;
    });
}

test('기념일 주간에 작년 추억을 열고 고른 장소만 올해 일정에 담는다', async ({page, browser, baseURL}, info) => {
  await login(page,'sky');
  const title = '작년의 산책 '+randomUUID().slice(0,6);
  const last = '2025-01-02';
  // Only the anniversary and today's browser clock are fixtures; schedules, photos and memories are real.
  await page.route('**/back/api/married/info', async route => {
    const res = await route.fetch();
    await route.fulfill({response:res,json:{...await res.json(),marriedDay:'2020-01-02'}});
  });
  const source = await api(page,'/schedules','POST',{scheduleDate:last,scheduleName:title,repeatCycle:'NONREPEAT'});
  const ids:number[] = [source.scheduleId];
  let memoryId:number|undefined, photo:number|undefined;
  const partner=await browser.newContext({baseURL});
  const peer=await partner.newPage();
  try {
    await login(peer,'sea');
    for (const [i,actor] of [page,peer].entries()) {
      photo=await upload(actor);
      memoryId=(await api(actor,'/memory','POST',{scheduleId:source.scheduleId,scheduleName:title,scheduleDate:last,
        pictureId:photo,comment:i===0 ? '손잡고 오래 걸은 날' : '걷다가 쉬어 간 오후',
        placeMemories:['바닷길','동네 책방'].map((name,j)=>({
          place:{place_name:name+title,address_name:'서울 성동구',x:'127.04',y:'37.54'},pictureIds:j===0 ? [photo] : [],
          rating:5,comment:i===1 ? '바람이 참 좋았어' : ['파도 소리를 들었어','같이 책을 골랐어'][j]}))})).memoryId;
      photo=undefined;
    }
    const link=page.getByRole('link',{name:/작년 결혼기념일/});
    await page.clock.setFixedTime(new Date('2025-12-29T14:00:00+09:00'));
    await page.goto('/anniversary');
    await expect(page.getByText('지금은 열려 있는 기념일 추억이 없어요.')).toBeVisible();
    await page.clock.setFixedTime(new Date('2025-12-30T14:00:00+09:00'));
    await page.goto('/main');
    await expect(link).toBeVisible();
    await link.click();
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await expect(page.getByText(/파도 소리를 들었어/)).toBeVisible();
    await expect.poll(()=>page.getByRole('img',{name:/바닷길.*사진 1/}).evaluateAll(imgs=>imgs.some(img=>(img as HTMLImageElement).naturalWidth>0))).toBe(true);
    await expect(page.getByText(/걷다가 쉬어 간 오후/)).toBeVisible();
    const section=page.locator('section').filter({has:page.getByRole('heading',{name:title,exact:true})});
    await expect(section.getByRole('heading',{level:4})).toHaveText(['1. 바닷길'+title,'2. 동네 책방'+title]);
    await section.getByRole('button',{name:'동네 책방'+title+' 올해 일정에 담기'}).click();
    await page.screenshot({path:info.outputPath('anniversary.png')});
    await page.getByRole('button',{name:/올해도 여기 갈까/}).click();
    await expect(page.getByText('2026-01-02',{exact:true})).toBeVisible();
    await expect(page.getByText('바닷길'+title,{exact:true})).toHaveCount(0);
    await page.getByRole('textbox').first().fill('올해의 산책');
    const saved=page.waitForResponse(r=>r.url().endsWith('/back/api/schedules')&&r.request().method()==='POST');
    await page.getByRole('button',{name:'저장하기'}).click();
    const result=await saved;
    const {scheduleId}=await result.json();
    ids.push(scheduleId);
    await expect(page).toHaveURL(/calendar\?date=2026-01-02$/);
    const schedule=await api(page,'/schedules/'+scheduleId,'GET');
    expect(schedule.plannedStops.map((s:{name:string})=>s.name)).toEqual(['동네 책방'+title]);
  } finally {
    if(memoryId) await api(page,'/memory/'+memoryId,'DELETE');
    if(photo) await api(page,'/pictures/single/'+photo,'DELETE');
    await partner.close();
    for(const id of ids) await api(page,'/schedules/'+id,'DELETE');
  }
});

test('기념일 당일이어도 작년 추억이 없으면 홈에 이벤트를 표시하지 않는다', async ({page})=>{
  await login(page,'sky');
  await page.route('**/back/api/married/info',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,json:{...await response.json(),marriedDay:'2020-01-02'}});
  });
  await page.route('**/back/api/schedules/calendar-daily?date=2025-01-02',
    route=>route.fulfill({json:{schedules:[]}}));
  await page.clock.setFixedTime(new Date('2026-01-02T00:01:00+09:00'));
  const empty=page.waitForResponse(r=>r.url().includes('calendar-daily?date=2025-01-02'));
  await page.goto('/main');
  await empty;
  await expect(page.getByRole('link',{name:/작년 결혼기념일/})).toHaveCount(0);
  await page.goto('/anniversary');
  await expect(page.getByRole('status')).toHaveText('지금은 열려 있는 기념일 추억이 없어요.');
});
