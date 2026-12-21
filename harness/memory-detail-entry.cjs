// VVUE_BASE_URL=http://127.0.0.1:32237 node harness/memory-detail-entry.cjs
const {chromium, devices, expect} = require('@playwright/test');

async function main() {
  const baseURL = process.env.VVUE_BASE_URL;
  if (!['localhost','127.0.0.1'].includes(new URL(baseURL).hostname)) throw Error('Local Next server required');
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({...devices['iPhone 13'], baseURL, serviceWorkers:'block'});
    const date = '2025-02-15';
    const schedule = {id:33, scheduleName:'월간 산책', curDate:date, occurrenceId:55, marriedId:1};
    const visit = {memoryId:71, wroteMemory:false, scheduleResDto:schedule};
    const author = {id:1, nickname:'하늘'};
    const viewer = {id:2, nickname:'바다'};
    const memory = {id:71, scheduleInfo:{id:33, name:schedule.scheduleName, date},
      userMemories:[{id:11, user:author, comment:'첫 기록'}], placeMemories:[]};
    let visits = [], locked = false, dayRequests = 0;
    const link = name => page.getByRole('link', {name, exact:true});
    await page.route('**/api/auth/session', r => r.fulfill({json:{user:{name:'QA'}, expires:'2099-01-01'}}));
    await page.route('**/back/api/**', r => {
      const url = new URL(r.request().url());
      let json = {};
      switch (url.pathname.slice('/back/api'.length)) {
        case '/landing/stage': json = {stage:'complete'}; break;
        case '/users': json = viewer; break;
        case '/memory/71': json = locked ? {...memory, letterSender:author.nickname,
          userMemories:[], placeMemories:[]} : memory; break;
        case '/memory/71/reply':
          locked = false;
          memory.userMemories.push({id:12, user:viewer, comment:r.request().postDataJSON().comment});
          break;
        case '/schedules/calendar-daily':
          dayRequests++;
          json = {schedules:url.searchParams.get('date') === date ? visits : []};
          break;
      }
      return r.fulfill({json});
    });
    async function openDay() {
      const response = page.waitForResponse('**/schedules/calendar-daily?*');
      await page.goto('/memory/71');
      await response;
      await page.waitForLoadState('networkidle');
      await expect(page.getByText('첫 기록',{exact:true})).toBeVisible();
    }
    for (const rows of [[], [{...visit, memoryId:72}], [{...visit, wroteMemory:true}],
      ...[{id:34}, {curDate:'2025-01-15'}, {personalOwnerId:1}].map(change =>
        [{...visit, scheduleResDto:{...schedule,...change}}])]) {
      visits = rows;
      await openDay();
      await expect(link('추억 남기기')).toHaveCount(0);
      await expect(link('내 추억 수정')).toHaveCount(0);
    }
    visits = [visit];
    memory.placeMemories = [{place:{id:'5',placeName:'서울숲'}, pictures:[],
      comments:[{id:13, user:viewer, comment:'장소 후기만', pictures:[]}]}];
    await openDay();
    await expect(page.getByText('장소 후기만')).toBeVisible();
    await expect(link('내 추억 수정')).toHaveCount(0);
    await expect(link('추억 남기기')).toBeVisible();
    await page.goto('/memory/71/edit');
    await expect(page.getByText('수정할 내 추억이 없어요.')).toBeVisible();
    await expect(link('추억 상세로')).toHaveAttribute('href','/memory/71');

    locked = true;
    const before = dayRequests;
    await page.goto('/memory/71');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('첫 기록')).toHaveCount(0);
    await expect(link('추억 남기기')).toHaveCount(0);
    await page.getByRole('button',{name:'내 한마디 남기기'}).tap();
    await page.getByLabel('나의 한마디').fill('답장');
    await page.getByRole('button',{name:'저장하고 함께 읽기'}).tap();
    await expect(page.getByText('첫 기록',{exact:true})).toBeVisible();
    await expect(link('내 추억 수정')).toBeVisible();
    expect(dayRequests).toBe(before);
    console.log('PASS 추억·일정·날짜 불일치, 삭제·개인 일정, 장소 후기만 있는 경우, 잠금과 답장');
  } finally {
    await browser.close();
  }
}
main().catch(error => {console.error(error); process.exitCode = 1;});
