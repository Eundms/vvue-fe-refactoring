import {expect, test} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {api, login} from './k3sAccounts';

test('개인별 알림 설정과 같은 회차의 장소 변경 묶음', async ({browser, page, baseURL}) => {
  const partner = await browser.newContext({baseURL});
  const peer = await partner.newPage();
  const title = '설정 검증 ' + randomUUID().slice(0,8);
  const prefs = '/notify/settings';
  let before: any, id: number | undefined;
  try {
    await Promise.all([login(page,'sky'), login(peer,'sea')]);
    before = await api(peer,prefs,'GET');
    const other = await api(page,prefs,'GET');
    await api(peer,prefs+'/reminders','PUT',[0]);
    await api(peer,prefs+'/quiet','PUT',{start:'23:00',end:'08:00'});
    await api(peer,prefs+'/activity/schedule','PUT',false);
    await api(peer,prefs+'/activity/places','PUT',true);
    await peer.goto('/settings');
    await expect(peer.getByRole('switch',{name:'당일',exact:true})).toBeChecked();
    await expect(peer.getByRole('switch',{name:'일정 변경',exact:true})).not.toBeChecked();
    await peer.getByRole('button', {name:'시간 수정'}).click();
    await expect(peer.getByLabel('시작',{exact:true})).toHaveValue('23:00');
    await expect(peer.getByLabel('종료',{exact:true})).toHaveValue('08:00');
    expect(await api(page,prefs,'GET')).toEqual(other);
    const schedule = await api(page,'/schedules','POST',{scheduleName:title,scheduleDate:'2032-01-31',repeatCycle:'MONTHLY'});
    id = schedule.scheduleId;
    const inbox = async () => (await api(peer,'/notify?size=30&nextCursor=-1','GET')).vvueNotificationResDtoList
      .filter((n:{content:{body:string}})=>n.content.body.includes(title));
    expect(await inbox()).toHaveLength(0);
    for (const name of ['서울숲','북서울미술관']) {
      await api(page,'/schedules/'+id+'/visits/2032-03-31','PUT',{plannedStops:[{name}]});
    }
    expect(await inbox()).toHaveLength(1);
    expect((await inbox())[0].data.targetPath).toBe('/calendar?date=2032-03-31');
    const places = peer.getByRole('switch',{name:'방문 장소 변경'});
    await places.click();
    await expect(places).not.toBeChecked();
    await expect.poll(async()=> (await api(peer,prefs,'GET')).activityMask & 2).toBe(0);
    await api(page,'/schedules/'+id+'/visits/2032-05-31','PUT',{plannedStops:[]});
    expect(await inbox()).toHaveLength(1);
  } finally {
    try {
      if (id) await api(page,'/schedules/'+id,'DELETE');
      if (before) {
        await api(peer,prefs+'/reminders','PUT',before.reminderDays);
        await api(peer,prefs+'/quiet','PUT',{start:before.quietStart,end:before.quietEnd});
        await api(peer,prefs+'/activity/schedule','PUT',!!(before.activityMask & 1));
        await api(peer,prefs+'/activity/places','PUT',!!(before.activityMask & 2));
      }
    } finally { await partner.close(); }
  }
});

test('같은 회차라도 각 계정이 선택한 날에만 알림이 도착한다', async ({browser,page,baseURL}) => {
  const {execFile} = await import('node:child_process');
  const {promisify} = await import('node:util');
  const {join} = await import('node:path');
  const partner = await browser.newContext({baseURL});
  const peer = await partner.newPage();
  const title = '미리알림 검증 ' + randomUUID().slice(0,8);
  let previous: number[][] = [];
  let id: number | undefined;
  try {
    await Promise.all([login(page,'sky'),login(peer,'sea')]);
    const pages = [page,peer];
    previous = await Promise.all(pages.map(async p=>(await api(p,'/notify/settings','GET')).reminderDays));
    await api(page,'/notify/settings/reminders','PUT',[1]);
    await api(peer,'/notify/settings/reminders','PUT',[0]);
    id = (await api(page,'/schedules','POST',{scheduleName:title,scheduleDate:'2032-01-31',repeatCycle:'MONTHLY'})).scheduleId;
    for (const lead of ['1','0']) {
      await promisify(execFile)('python3',[join(__dirname,'reminders','deliver.py'),String(id),title,'2032-03-31',lead]);
      const counts = await Promise.all(pages.map(async p=>(await api(p,'/notify?size=20&nextCursor=-1','GET')).vvueNotificationResDtoList
        .filter((n:{content:{body:string};data:{targetPath?:string}})=>n.content.body.includes(title) && n.data.targetPath==='/calendar?date=2032-03-31')));
      expect(counts[0].map((n:{content:{body:string}})=>n.content.body)).toEqual(['일정('+title+')이 1일 남았어요']);
      expect(counts[1].map((n:{content:{body:string}})=>n.content.body)).toEqual(lead === '0' ? ['오늘은 '+title+' 일정이 있어요.'] : []);
    }
  } finally {
    try {
      if (id) await api(page,'/schedules/'+id,'DELETE');
      if (previous.length) await Promise.all([page,peer].map((p,i)=>api(p,'/notify/settings/reminders','PUT',previous[i])));
    } finally { await partner.close(); }
  }
});
