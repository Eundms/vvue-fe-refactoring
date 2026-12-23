// Run against a local Next server with VVUE_BASE_URL. All API data is synthetic.
const {chromium,devices,expect}=require('@playwright/test');

async function main(){
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage({...devices['iPhone 13'],baseURL:process.env.VVUE_BASE_URL,serviceWorkers:'block'});
    const date='2025-02-15';
    const schedule={id:7,scheduleName:'월간 산책',dateType:'NORMAL',repeatCycle:'MONTHLY',
      scheduleDate:'2025-01-15',curDate:date,plannedStops:[
        {name:'서울숲',address:'서울 성동구 뚝섬로 273',lat:37.54,lng:127.04,kakaoPlaceId:'123'},
        {name:'성수역',address:'서울 성동구 아차산로 100',lat:37.54,lng:127.05,kakaoPlaceId:'456'}]};
    let posted;
    await page.route('**/api/auth/session',r=>r.fulfill({json:{user:{name:'QA'},expires:'2099-01-01'}}));
    await page.route('**/back/api/**',async r=>{
      const path=new URL(r.request().url()).pathname;
      let json={};
      if(path.endsWith('/landing/stage')) json={stage:'complete'};
      if(path.endsWith('/visits/'+date)) json=schedule;
      if(path.endsWith('/calendar-daily')) json={schedules:[{memoryId:null,wroteMemory:false,scheduleResDto:schedule}]};
      if(path.endsWith('/memory') && r.request().method()==='POST'){
        posted=r.request().postDataJSON(); json={memoryId:1};
      }
      await r.fulfill({json});
    });
    const entry=page.locator('main footer').getByRole('link',{name:'추억 남기기'});
    const stops=schedule.plannedStops;
    for(const width of [360,390]){
      await page.setViewportSize({width,height:780});
      schedule.plannedStops=Array.from({length:12},(_,i)=>({...stops[i%2],name:'장소 '+(i+1)}));
      await page.goto('/d-day/7?date='+date);
      await expect(entry).toBeInViewport({ratio:1});
      const before=await entry.boundingBox();
      expect(before.width).toBe(width-32);
      expect(before.y+before.height).toBeGreaterThan(740);
      const last=page.locator('main ol li').last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ratio:1});
      expect(await entry.boundingBox()).toEqual(before);
      const box=await last.boundingBox();
      expect(box.y+box.height).toBeLessThanOrEqual(before.y);
    }
    schedule.plannedStops=stops;
    await page.goto('/d-day/7?date='+date);
    await expect(page.getByText('서울숲',{exact:true})).toBeVisible();
    await page.getByRole('link',{name:'추억 남기기'}).click();
    const place=i=>page.getByRole('textbox',{name:'방문 장소 '+i,exact:true});
    await expect(place(1)).toHaveValue('서울숲');
    schedule.plannedStops.reverse();
    await page.goBack();
    await expect(page.getByRole('link',{name:'추억 남기기'})).toBeVisible();
    await expect(page.locator('main ol li').first()).toContainText('성수역');
    await page.getByRole('link',{name:'추억 남기기'}).click();
    await expect(place(1)).toHaveValue('성수역');
    await expect(place(2)).toHaveValue('서울숲');
    await expect(page.getByText(schedule.plannedStops[0].address,{exact:true})).toBeVisible();
    await page.getByRole('textbox',{name:'이곳에서의 추억'}).first().fill('산책 시작');
    await page.getByRole('button',{name:'저장하기',exact:true}).click();
    await expect.poll(()=>posted?.placeMemories[0]?.place).toMatchObject({place_name:'성수역',id:'456',
      address_name:'서울 성동구 아차산로 100',x:'127.05',y:'37.54'});
    expect(posted.scheduleDate).toBe(date);
    console.log('PASS 회차 날짜, 재진입 후 최신 방문 순서, 주소·카카오 ID·좌표 저장');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
