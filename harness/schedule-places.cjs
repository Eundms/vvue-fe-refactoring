// VVUE_BASE_URL=http://127.0.0.1:32265 node harness/schedule-places.cjs
const {chromium, devices, expect} = require('@playwright/test');

async function main() {
  const baseURL = process.env.VVUE_BASE_URL;
  if (!['localhost','127.0.0.1'].includes(new URL(baseURL).hostname)) throw Error('Local Next server required');
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({...devices['iPhone 13'], baseURL, serviceWorkers:'block'});
    const date = '2027-02-27';
    const start = '2026-02-27';
    const schedule = {id:7, scheduleName:'톰 생일', dateType:'MALEBIRTHDAY', repeatCycle:'YEARLY',
      scheduleDate:start, marriedId:1};
    const visits = {[start]:[{name:'작년 장소'}], [date]:[]};
    const writes = [];
    let failVisit = false;
    await page.route('**/api/auth/session',r=>r.fulfill({json:{user:{name:'QA'},expires:'2099-01-01'}}));
    await page.route('**/back/api/**',r=>{
      const req = r.request();
      const path = new URL(req.url()).pathname.slice('/back/api'.length);
      const visit = path.match(/^\/schedules\/7\/visits\/(.+)$/)?.[1];
      if (visit || path === '/schedules/7') {
        if (req.method() === 'PUT') {
          const body = req.postDataJSON();
          writes.push({path,body});
          if (visit && failVisit) return r.fulfill({status:500,json:{}});
          const {plannedStops, ...fields} = body;
          if (!visit) Object.assign(schedule,fields);
          if (plannedStops) visits[visit || start] = plannedStops;
        }
        return r.fulfill({json:{...schedule,curDate:visit || start,plannedStops:visits[visit || start]}});
      }
      const data = {'/users':{id:1},'/landing/stage':{stage:'complete'},'/schedules/calendar-daily':{schedules:[]}};
      return r.fulfill({json:data[path] ?? {}});
    });
    const detail = '/d-day/7?date='+date;
    const edit = page.getByRole('link',{name:'일정 수정'});
    const button = name=>page.getByRole('button',{name,exact:true});
    const region = page.getByRole('region',{name:'방문 예정 장소',exact:true});
    const save = async () => {
      await button('저장하기').tap();
      await edit.waitFor();
    };
    const add = async name=>{
      await button('지도에서 장소 추가').tap();
      await page.getByLabel('장소 이름').fill(name);
      await button('이름만 저장').tap();
    };
    await page.goto(detail);
    await edit.waitFor();
    await expect(region).toHaveCount(0);
    await expect(page.getByText('이날 장소 수정')).toHaveCount(0);
    await edit.tap();
    await expect(page.getByLabel('일정명')).toHaveValue('톰 생일');
    await expect(button(start)).toBeVisible();
    await expect(region).toContainText(date);
    await add('식당');
    await add('카페');
    await button('카페 위로').tap();
    await save();
    await expect(page).toHaveURL(new URL(detail,baseURL).href);
    await expect(region.locator('strong')).toHaveText(['카페','식당']);
    await expect(page.getByText('이날 장소 수정')).toHaveCount(0);
    expect(writes).toEqual([{path:'/schedules/7/visits/'+date,body:{plannedStops:[{name:'카페'},{name:'식당'}]}}]);
    await edit.tap();
    await page.getByLabel('일정명').fill('생일 저녁');
    await button('카페 삭제').tap();
    failVisit = true;
    await button('저장하기').tap();
    await expect(page.getByText(/일정은 저장했지만/)).toBeVisible();
    failVisit = false;
    await save();
    expect(writes.slice(1).map(w=>w.path)).toEqual(['/schedules/7','/schedules/7/visits/'+date,'/schedules/7/visits/'+date]);
    expect(writes[1].body).not.toHaveProperty('plannedStops');
    await expect(region.locator('strong')).toHaveText(['식당']);
    await edit.tap();
    await button('식당 삭제').tap();
    await save();
    await expect(region).toHaveCount(0);
    await page.goto('/d-day/7?date='+start);
    await expect(region.locator('strong')).toHaveText(['작년 장소']);
    schedule.repeatCycle = 'MONTHLY';
    const month = '2026-03-27';
    visits[month] = [{name:'첫 장소'}];
    await page.goto('/d-day/7?date='+month);
    await edit.tap();
    await button('첫 장소 수정').tap();
    await page.getByLabel('장소 이름').fill('수정한 장소');
    await button('이름만 저장').tap();
    await button('매년 반복').tap();
    await expect(button('저장하기')).toBeDisabled();
    await button('시작일과 반복 설정 되돌리기').tap();
    await save();
    expect(writes.at(-1).path).toBe('/schedules/7/visits/'+month);
    expect(visits[month]).toEqual([{name:'수정한 장소'}]);
    expect(visits[start]).toEqual([{name:'작년 장소'}]);
    await edit.tap();
    await page.getByLabel('일정명').fill('월간 산책');
    await save();
    expect(writes.at(-1).path).toBe('/schedules/7');
    expect(writes.at(-1).body).not.toHaveProperty('plannedStops');
    await expect(region.locator('strong')).toHaveText(['수정한 장소']);
    schedule.repeatCycle = 'NONREPEAT';
    schedule.dateType = 'NORMAL';
    await page.goto('/d-day/7');
    await edit.tap();
    await add('공원');
    await save();
    expect(writes.at(-1).path).toBe('/schedules/7');
    await expect(region.locator('strong')).toHaveText(['작년 장소','공원']);
    schedule.personalOwnerId = 2;
    await page.goto('/d-day/7');
    await expect(region).toBeVisible();
    await expect(edit).toHaveCount(0);
    await page.goto('/d-day/7/edit');
    await expect(page.getByText('이 일정을 열 수 없어요')).toBeVisible();
    console.log('PASS 빈 장소 숨김, 생일·월간 회차 격리, 추가·순서·삭제, 부분 저장 재시도, 단일·개인 일정');
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
