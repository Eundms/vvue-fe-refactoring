import {devices, expect, test, type Page} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import type {GetEachMemoryProps} from '../src/apis/memoryApi';
import type {PlannedStop} from '../src/apis/schedulesApi';
import {api, login} from './k3sAccounts';

test.use({...devices['iPhone 13'], defaultBrowserType:'chromium', serviceWorkers:'block'});

async function memorySnapshot(page:Page, path:string) {
  const {placeMemories,userMemories}:GetEachMemoryProps = await api(page,path,'GET');
  const places = [...placeMemories].sort((a,b)=>a.place.id.localeCompare(b.place.id));
  const ids = [...places.flatMap(p=>p.pictures.map(pic=>pic.id)), ...userMemories.flatMap(n=>n.picture ? [n.picture.id] : [])];
  const digests = await page.evaluate(async ids=>Promise.all(ids.map(async id=>{
    const res = await fetch('/back/api/pictures/content/'+id,{headers:{Authorization:localStorage.accessToken},cache:'no-store'});
    if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw Error('사진 조회 실패 '+res.status);
    const bytes=await res.arrayBuffer();
    if (!bytes.byteLength) throw Error('빈 사진');
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
  })),ids);
  return {places,userMemories,digests};
}

for (const cycle of ['NONREPEAT','MONTHLY'] as const) {
  test(cycle+' 예정 장소와 추억 장소·사진·글이 양방향으로 독립적이다',async ({page})=>{
    const tag=randomUUID().slice(0,8);
    const title='장소 보존 QA '+tag;
    const date='2026-12-02';
    const seriesDate=cycle==='MONTHLY'?'2026-11-02':date;
    const names=['서점','카페','공원'].map(n=>n+' '+tag);
    const stops=names.map((name,i)=>({name,memo:'방문 '+(i+1)}));
    const config={scheduleName:title,scheduleDate:seriesDate,repeatCycle:cycle};
    await login(page,'sky');
    const {scheduleId}=await api(page,'/schedules','POST',{...config,plannedStops:stops});
    const series='/schedules/'+scheduleId;
    const visit=series+'/visits/'+date;
    const detail='/d-day/'+scheduleId+'?date='+date;
    const getVisit=()=>api(page,visit,'GET');
    const changePlan=(plannedStops:PlannedStop[])=>cycle==='MONTHLY'
      ? api(page,visit,'PUT',{plannedStops}) : api(page,series,'PUT',{...config,plannedStops});
    let memoryPath:string|undefined;
    try {
      if (cycle==='MONTHLY') await changePlan(stops);
      await page.goto(detail);
      await page.getByRole('link',{name:'추억 남기기',exact:true}).click();
      const notes=page.getByRole('textbox',{name:'이곳에서의 추억'});
      for (const [i,name] of names.entries()) {
        await expect(page.getByRole('textbox',{name:'방문 장소 '+(i+1),exact:true})).toHaveValue(name);
        await notes.nth(i).fill(name+'에서 보낸 시간');
        await page.getByLabel('사진 선택',{exact:true}).nth(i).setInputFiles(join(__dirname,'../public/images/icon-'+[192,256,384][i]+'x'+[192,256,384][i]+'.png'));
      }
      await page.getByRole('textbox',{name:'하루를 돌아보며'}).fill(title+' 소감');
      await page.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname,'../public/images/icon-512x512.png'));
      await page.getByRole('button',{name:'저장하기',exact:true}).click();
      await expect(page).toHaveURL(/\/memory\/\d+$/);
      memoryPath=new URL(page.url()).pathname;
      const path=memoryPath;
      const before=await memorySnapshot(page,path);
      expect(before.userMemories[0].comment).toBe(title+' 소감');
      expect(before.digests).toHaveLength(4);
      for (const name of names) {
        const entry=before.places.find(p=>p.place.placeName===name);
        expect(entry?.comments[0].comment).toBe(name+'에서 보낸 시간');
        expect(entry?.pictures).toHaveLength(1);
      }
      const renamed={name:'미술관 '+tag,memo:'변경한 메모'};
      for (const plan of [[stops[2],renamed,stops[0]],[renamed,stops[0]]]) {
        await changePlan(plan);
        expect((await getVisit()).plannedStops.map((s:PlannedStop)=>[s.name,s.memo])).toEqual(plan.map(s=>[s.name,s.memo]));
        expect(await memorySnapshot(page,path)).toEqual(before);
      }
      const baseline=await getVisit();
      async function expectPlanPreserved() {
        const actual=await getVisit();
        expect(actual.occurrenceId).toEqual(baseline.occurrenceId);
        expect(actual.plannedStops).toEqual(baseline.plannedStops);
        await page.goto(detail);
        const rows=page.locator('main ol li');
        await expect(rows).toHaveCount(2);
        await expect(rows.nth(0)).toContainText(renamed.name);
        await expect(rows.nth(1)).toContainText(names[0]);
      }
      await page.goto(path+'/edit');
      const place=page.getByRole('textbox',{name:'방문 장소 1',exact:true});
      await expect(place).not.toHaveValue('');
      const originalName=await place.inputValue();
      const replacement='산책길 '+tag;
      await place.fill(replacement);
      await page.getByRole('button',{name:'저장하기',exact:true}).click();
      await expect(page).toHaveURL(url=>url.pathname===path);
      const edited=await memorySnapshot(page,path);
      expect(edited.places.map(p=>p.place.placeName).sort()).toEqual(names.map(n=>n===originalName?replacement:n).sort());
      await expectPlanPreserved();
      await api(page,path,'DELETE');
      memoryPath=undefined;
      await expect(api(page,path,'GET')).rejects.toThrow('HTTP 404');
      await expectPlanPreserved();
    } finally {
      try { if (memoryPath) await api(page,memoryPath,'DELETE'); }
      finally { await api(page,series,'DELETE'); }
    }
  });
}
