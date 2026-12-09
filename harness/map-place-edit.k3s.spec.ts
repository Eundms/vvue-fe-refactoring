import {devices, expect, test} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {api, login} from './k3sAccounts';

test.use({...devices['iPhone 13'], defaultBrowserType:'chromium', serviceWorkers:'block'});

test('지도에서 추억을 열어 내 장소를 수정하면 사진과 글이 새 장소에 표시된다', async ({page})=>{
  await login(page,'sky');
  const tag = randomUUID().slice(0,8);
  const alias = '우리 카페 '+tag;
  const date = '2026-12-06';
  const schedules:number[]=[], memories:number[]=[];
  try {
    const stop={name:alias};
    const {scheduleId}=await api(page,'/schedules','POST',{
      scheduleName:'장소 수정 QA '+tag,scheduleDate:date,repeatCycle:'NONREPEAT',plannedStops:[stop],
    });
    schedules.push(scheduleId);
    await page.goto('/memory/create?scheduleId='+scheduleId+'&scheduleDate='+date);
    await page.getByRole('textbox',{name:'이곳에서의 추억'}).fill('방문 기록 '+tag);
    await page.getByLabel('사진 선택',{exact:true}).setInputFiles(join(__dirname,'../public/images/icon-192x192.png'));
    await page.getByRole('button',{name:'저장하기',exact:true}).click();
    await expect(page).toHaveURL(/\/memory\/\d+$/);
    const mid=Number(new URL(page.url()).pathname.split('/').pop());
    memories.push(mid);
    const detail=await api(page,'/memory/'+mid,'GET');
    expect(detail.placeMemories[0].pictures).toHaveLength(1);
    await page.goto('/memory-map');
    const list=page.getByRole('list',{name:'최근 방문순 장소'});
    await list.getByRole('button',{name:new RegExp(alias)}).click();
    const sheet=page.getByRole('dialog');
    await expect(sheet.getByRole('button',{name:/카카오맵 장소 연결|다른 지점으로 변경|연결 해제/})).toHaveCount(0);
    await sheet.getByRole('link',{name:/추억 열기/}).click();
    await page.getByRole('link',{name:'내 추억 수정'}).click();
    const updated=alias+' 새 장소';
    await page.getByRole('textbox',{name:'방문 장소 1',exact:true}).fill(updated);
    await page.getByRole('button',{name:'저장하기',exact:true}).click();
    await expect(page).toHaveURL('/memory/'+mid);
    await page.goto('/memory-map');
    await list.getByRole('button',{name:new RegExp(updated)}).click();
    await expect(sheet).toContainText('방문 기록 '+tag);
    await expect(sheet.getByRole('img',{name:updated+' 사진 1'})).toBeVisible();
  } finally {
    for(const mid of memories) await api(page,'/memory/'+mid,'DELETE');
    for(const id of schedules) await api(page,'/schedules/'+id,'DELETE');
  }
});
