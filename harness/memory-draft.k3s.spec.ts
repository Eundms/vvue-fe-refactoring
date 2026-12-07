import {chromium,devices,expect,test,type Page} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {api,login} from './k3sAccounts';

test.use({...devices['iPhone 13'],defaultBrowserType:'chromium',serviceWorkers:'block'});

test('앱 종료 뒤 초안을 이어 쓰고 같은 일정의 다른 날짜 및 상대 계정과 분리한다',async ({page:peer,baseURL},info)=>{
  const profile=await mkdtemp(join(tmpdir(),'vvue-draft-'));
  const launch=()=>chromium.launchPersistentContext(profile,{
    ...devices['iPhone 13'],channel:info.project.use.channel,baseURL,serviceWorkers:'block',timezoneId:'Asia/Seoul',
  });
  let app=await launch();
  let writer=await app.newPage();
  const title='초안 '+randomUUID().slice(0,8);
  const first='2026-11-02',second='2026-12-02';
  let sid:number|undefined,mid:number|undefined,oldMask:number|undefined;
  const writes:string[]=[];
  const watch=(p:Page)=>p.on('request',r=>{
    if (r.method()!=='GET' && /\/back\/api\/(?:memory|pictures)(?:\/|$)/.test(new URL(r.url()).pathname)) writes.push(r.method()+' '+new URL(r.url()).pathname);
  });
  const detail=(d:string)=>'/d-day/'+sid+'?date='+d;
  const open=async(p:Page,date:string,label:string)=>{
    await p.goto(detail(date));
    await p.getByRole('link',{name:label,exact:true}).click();
  };
  const day=(p:Page)=>p.getByRole('textbox',{name:'나의 한마디'});
  const photo=(p:Page)=>p.getByRole('img',{name:'사진 1',exact:true});
  const relatedInbox=async()=>(await api(peer,'/notify?size=30&nextCursor=-1','GET')).vvueNotificationResDtoList
    .filter((n:{content:{body:string}})=>n.content.body.includes(title) && n.content.body.includes('추억'));
  try {
    await Promise.all([login(writer,'sky'),login(peer,'sea')]);
    expect((await api(writer,'/users','GET')).id).not.toBe((await api(peer,'/users','GET')).id);
    oldMask=(await api(peer,'/notify/settings','GET')).activityMask;
    if (!(Number(oldMask)&4)) await api(peer,'/notify/settings/activity/memory','PUT',true);
    sid=(await api(writer,'/schedules','POST',{scheduleName:title,scheduleDate:first,repeatCycle:'MONTHLY',plannedStops:[{name:title+' 카페'}]})).scheduleId;
    watch(writer);
    await open(writer,first,'추억 남기기');
    await writer.getByRole('button',{name:'기분 이모지 선택'}).click();
    await writer.getByRole('button',{name:'즐거움',exact:true}).click();
    await day(writer).fill(title+' 첫날 소감');
    await writer.getByRole('textbox',{name:'이곳에서의 추억'}).fill(title+' 카페에서');
    await writer.getByLabel('사진 선택',{exact:true}).setInputFiles(join(__dirname,'../public/images/icon-192x192.png'));
    await writer.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname,'../public/images/icon-256x256.png'));
    await expect(writer.getByText('이 기기에 임시저장했어요.',{exact:true})).toBeVisible();
    const form=writer.locator('#createMemory');
    await form.evaluate(el=>{const scroll=el.closest('.vvue-scroll')!;scroll.scrollTop=scroll.scrollHeight;});
    const status=form.getByRole('status');
    const sharing=form.getByText('저장하면 상대가 바로 읽을 수 있어요.',{exact:true});
    const submit=writer.getByRole('button',{name:'저장하기',exact:true});
    await expect(status).toBeInViewport({ratio:1});
    const [noteBox,sharingBox,buttonBox]=await Promise.all([status.boundingBox(),sharing.boundingBox(),submit.boundingBox()]);
    expect(noteBox!.y).toBeGreaterThan(sharingBox!.y+sharingBox!.height);
    expect(buttonBox!.y-(noteBox!.y+noteBox!.height)).toBeGreaterThanOrEqual(16);
    await app.close();
    app=await launch();writer=await app.newPage();watch(writer);
    await open(writer,second,'추억 남기기');
    await expect(day(writer)).toHaveValue('');
    await expect(photo(writer)).toHaveCount(0);
    await day(writer).fill(title+' 둘째 날');
    await expect(writer.getByText('이 기기에 임시저장했어요.',{exact:true})).toBeVisible();
    await open(writer,first,'이어서 쓰기');
    await expect(writer.getByRole('button',{name:'즐거움 · 기분 변경'})).toBeVisible();
    await expect(day(writer)).toHaveValue(title+' 첫날 소감');
    await expect(writer.getByRole('textbox',{name:'이곳에서의 추억'})).toHaveValue(title+' 카페에서');
    await expect(photo(writer)).toBeVisible();
    await expect(writer.getByRole('img',{name:'이날의 대표 사진 1',exact:true})).toBeVisible();
    await open(peer,first,'추억 남기기');
    await expect(day(peer)).toHaveValue('');
    await expect(photo(peer)).toHaveCount(0);
    const getMemoryId=async()=> (await api(peer,'/schedules/calendar-daily?date='+first,'GET')).schedules
      .find((s:{scheduleResDto:{id:number}})=>s.scheduleResDto.id===sid).memoryId;
    expect(await getMemoryId()).toBeFalsy();
    expect(JSON.stringify(await api(peer,'/memory-place','GET'))).not.toContain(title);
    expect(await relatedInbox()).toHaveLength(0);
    expect(writes).toEqual([]);
    await writer.getByRole('button',{name:'저장하기',exact:true}).click();
    await expect(writer).toHaveURL(/\/memory\/\d+$/);
    mid=Number(new URL(writer.url()).pathname.split('/').pop());
    const saved=await api(peer,'/memory/'+mid,'GET');
    expect(saved.userMemories[0].mood).toBe('JOY');
    expect(saved.userMemories[0].comment).toBe(title+' 첫날 소감');
    expect(saved.userMemories[0].picture.id).toBeGreaterThan(0);
    expect(saved.placeMemories[0].comments[0].comment).toBe(title+' 카페에서');
    expect(saved.placeMemories[0].pictures).toHaveLength(1);
    expect(await getMemoryId()).toBe(mid);
    await expect.poll(relatedInbox).toHaveLength(1);
    await open(writer,second,'이어서 쓰기');
    await expect(day(writer)).toHaveValue(title+' 둘째 날');
    await expect(photo(writer)).toHaveCount(0);
    await api(writer,'/memory/'+mid,'DELETE');mid=undefined;
    await open(writer,first,'추억 남기기');
    await expect(day(writer)).toHaveValue('');
  } finally {
    try {
      if(mid) await api(peer,'/memory/'+mid,'DELETE');
      if(sid) await api(peer,'/schedules/'+sid,'DELETE');
    } finally {
      try { if(oldMask!==undefined && !(oldMask&4)) await api(peer,'/notify/settings/activity/memory','PUT',false); }
      finally { await app.close(); await rm(profile,{recursive:true,force:true}); }
    }
  }
});
