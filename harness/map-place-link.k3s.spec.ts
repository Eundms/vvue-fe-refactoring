import {devices, expect, test} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {api, login} from './k3sAccounts';

test.use({...devices['iPhone 13'], defaultBrowserType:'chromium', serviceWorkers:'block'});

for (const sameName of [false,true]) test(sameName ? '같은 이름의 두 방문에서 날짜 하나와 전체의 지점을 변경해도 사진과 글이 보존된다' : '직접 입력한 카페를 연결하면 한 핀 아래 두 날짜의 사진과 글이 보존된다', async ({page})=>{
  await login(page,'sky');
  await page.goto('/memory-map');
  await page.waitForFunction(()=>typeof window.kakao?.maps?.services?.Places==='function');
  const query = '어니언 성수';
  const search = (query:string) => page.evaluate(term=>new Promise<kakao.maps.services.PlacesSearchResultItem>((resolve,reject)=>{
    new kakao.maps.services.Places().keywordSearch(term,(rows,status)=>{
      if(status==='OK' && rows.length) resolve(rows[0]); else reject(new Error('카카오 지점 검색 실패'));
    });
  }),query);
  const target = await search(query);
  const secondQuery = "어니언 안국";
  const second = await search(secondQuery);
  expect(second.id).not.toBe(target.id);
  const tag = randomUUID().slice(0,8);
  const alias = '우리 카페 '+tag;
  const dates = ['2026-11-13','2026-12-06'];
  const schedules:number[] = [], memories:number[] = [];
  const before:unknown[] = [];
  try {
    for(const [i,date] of dates.entries()){
      const stop=sameName || i===0?{name:alias}:{name:target.place_name,kakaoPlaceId:target.id,
        address:target.address_name,lat:Number(target.y),lng:Number(target.x)};
      const {scheduleId}=await api(page,'/schedules','POST',{
        scheduleName:'장소 연결 QA '+tag+' '+i,scheduleDate:date,repeatCycle:'NONREPEAT',plannedStops:[stop],
      });
      schedules.push(scheduleId);
      await page.goto('/memory/create?scheduleId='+scheduleId+'&scheduleDate='+date);
      await page.getByRole('textbox',{name:'이곳에서의 추억'}).fill('방문 기록 '+tag+' '+i);
      await page.getByLabel('사진 선택',{exact:true}).setInputFiles(join(__dirname,'../public/images/icon-192x192.png'));
      await page.getByRole('button',{name:'저장하기',exact:true}).click();
      await expect(page).toHaveURL(/\/memory\/\d+$/);
      const mid=Number(new URL(page.url()).pathname.split('/').pop());
      memories.push(mid);
      const detail=await api(page,'/memory/'+mid,'GET');
      expect(detail.placeMemories[0].pictures).toHaveLength(1);
      before.push(detail.placeMemories);
    }
    await page.goto('/memory-map');
    const list=page.getByRole('list',{name:'최근 방문순 장소'});
    await list.getByRole('button',{name:new RegExp(alias)}).click();
    await page.getByRole('button',{name:'카카오맵 장소 연결'}).click();
    if (sameName) {
      await page.getByRole('radio',{name:'전체 방문 변경'}).check();
      for (const date of dates) await expect(page.getByRole('list',{name:'변경할 방문 날짜'})).toContainText(date);
    }
    await page.getByRole('textbox',{name:'카카오 장소 검색어'}).fill(query);
    await page.getByRole('button',{name:'검색',exact:true}).click();
    await page.getByRole('list',{name:'카카오 검색 결과'}).getByRole('button').filter({hasText:target.place_name}).first().click();
    await page.getByRole('button',{name:'이 지점에 연결'}).click();
    await expect(page.getByRole('dialog').getByRole('heading',{name:target.place_name,exact:true})).toBeVisible();
    await page.reload();
    const province=page.getByRole('combobox',{name:'시·도',exact:true});
    await province.selectOption('서울');
    const district=page.getByRole('combobox',{name:'시·군·구',exact:true});
    await district.selectOption('성동구');
    await expect(list).toContainText(target.place_name);
    for(const box of [province,district]){
      await expect(box).toHaveCSS('border-radius','12px');
      await expect(box).toHaveCSS('height','44px');
    }
    await province.selectOption('');
    await expect(district).toHaveCount(0);
    await expect(list.getByRole('button',{name:new RegExp(alias)})).toHaveCount(0);
    await page.getByRole('searchbox',{name:'방문한 장소 검색'}).fill(target.place_name);
    const pin=page.getByRole('button',{name:target.place_name+' 추억 열기',exact:true});
    await expect(pin).toHaveCount(1);
    await pin.click();
    const sheet=page.getByRole('dialog');
    const records=sheet.locator('article').filter({hasText:tag});
    await expect(records).toHaveCount(2);
    for(const [i,mid] of memories.entries()){
      const card=records.nth(1-i);
      await expect(card).toContainText(dates[i]);
      await expect(card).toContainText('방문 기록 '+tag+' '+i);
      await expect(card.getByRole('img',{name:target.place_name+' 사진 1'})).toBeVisible();
      expect((await api(page,'/memory/'+mid,'GET')).placeMemories).toEqual(before[i]);
    }
    await sheet.getByRole('region',{name:alias+' 연결 관리'}).getByRole('button',{name:'다른 지점으로 변경'}).click();
    if (sameName) {
      await sheet.getByRole('radio',{name:'이날만 변경'}).check();
      const visit=sheet.getByRole('combobox',{name:'방문 선택'});
      await expect(visit).toHaveCSS('border-radius','12px');
      await expect(visit).toHaveCSS('height','44px');
      await visit.selectOption(String(memories[0]));
      const affected=sheet.getByRole('list',{name:'변경할 방문 날짜'});
      await expect(affected).toContainText(dates[0]);
      await expect(affected).not.toContainText(dates[1]);
    }
    await sheet.getByRole('textbox',{name:'카카오 장소 검색어'}).fill(secondQuery);
    await sheet.getByRole('button',{name:'검색',exact:true}).click();
    await sheet.getByRole('list',{name:'카카오 검색 결과'}).getByRole('button').filter({hasText:second.place_name}).first().click();
    await sheet.getByRole('button',{name:'이 지점에 연결'}).click();
    await expect(sheet.getByRole('heading',{name:second.place_name,exact:true})).toBeVisible();
    await page.reload();
    await page.getByRole('searchbox',{name:'방문한 장소 검색'}).fill(second.place_name);
    await page.getByRole('button',{name:second.place_name+' 추억 열기',exact:true}).click();
    await expect(records).toHaveCount(1);
    await expect(records.first()).toContainText(dates[0]);
    async function checkOriginals(){
      for(const [i,mid] of memories.entries())
        expect((await api(page,'/memory/'+mid,'GET')).placeMemories).toEqual(before[i]);
      const map=await api(page,'/memory-place','GET');
      const native=map.placeMemories.find((v:{place:{id:string}})=>v.place.id===target.id);
      expect(native.memoryAtPlaceDtos.map((v:{memoryId:number})=>v.memoryId)).toContain(memories[1]);
      expect(native.memoryAtPlaceDtos.map((v:{memoryId:number})=>v.memoryId)).not.toContain(memories[0]);
    }
    await checkOriginals();
    const controls=sheet.getByRole('region',{name:alias+' 연결 관리'});
    if (sameName) {
      await controls.getByRole('button',{name:'다른 지점으로 변경'}).click();
      await sheet.getByRole('radio',{name:'전체 방문 변경'}).check();
      const affected=sheet.getByRole('list',{name:'변경할 방문 날짜'});
      for (const date of dates) await expect(affected).toContainText(date);
      const thirdQuery='어니언 광장시장';
      const third=await search(thirdQuery);
      expect([target.id,second.id]).not.toContain(third.id);
      await sheet.getByRole('textbox',{name:'카카오 장소 검색어'}).fill(thirdQuery);
      await sheet.getByRole('button',{name:'검색',exact:true}).click();
      await sheet.getByRole('list',{name:'카카오 검색 결과'}).getByRole('button').filter({hasText:third.place_name}).first().click();
      await sheet.getByRole('button',{name:'이 지점에 연결'}).click();
      await expect(sheet.getByRole('heading',{name:third.place_name,exact:true})).toBeVisible();
      await page.reload();
      await page.getByRole('searchbox',{name:'방문한 장소 검색'}).fill(third.place_name);
      await page.getByRole('button',{name:third.place_name+' 추억 열기',exact:true}).click();
      await expect(records).toHaveCount(2);
      for (const [i,mid] of memories.entries()) {
        const card=records.filter({hasText:dates[i]});
        await expect(card).toContainText('방문 기록 '+tag+' '+i);
        await expect(card.getByRole('img',{name:third.place_name+' 사진 1'})).toBeVisible();
        expect((await api(page,'/memory/'+mid,'GET')).placeMemories).toEqual(before[i]);
      }
      return;
    }
    await controls.getByRole('button',{name:'연결 해제'}).click();
    await controls.getByRole('button',{name:'해제하기'}).click();
    await expect(sheet.getByRole('heading',{name:alias,exact:true})).toBeVisible();
    await page.reload();
    await list.getByRole('button',{name:new RegExp(alias)}).click();
    await expect(records).toHaveCount(1);
    await expect(records.first()).toContainText('방문 기록 '+tag+' 0');
    await expect(sheet.getByRole('button',{name:'카카오맵 장소 연결'})).toBeVisible();
    await checkOriginals();
  } finally {
    for(const mid of memories) await api(page,'/memory/'+mid,'DELETE');
    for(const id of schedules) await api(page,'/schedules/'+id,'DELETE');
  }
});
