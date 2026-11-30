import {test, expect} from '@playwright/test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {randomUUID} from 'node:crypto';
import {api, login} from './k3sAccounts';

const exec = promisify(execFile);
async function ego(script: string) {
  const {stdout, stderr} = await exec('ego-browser', ['nodejs', '-e', script], {timeout: 75000});
  return (stdout + stderr).trim();
}

// Opt in on a local desktop with ego lite signed in as the receiver, push enabled,
// and VVUE_TEST_PEER_USERNAME / VVUE_TEST_PEER_PASSWORD set for the linked sender.
test('ego lite에서 일정 수정 푸시를 열어 변경된 상세를 본다', async ({page, baseURL}) => {
  test.skip(!process.env.VVUE_TEST_PEER_USERNAME, 'Requires a signed-in ego lite and its paired QA account');
  const space = process.env.VVUE_EGO_SPACE_ID ? Number(process.env.VVUE_EGO_SPACE_ID)
    : Number(await ego('const t=await taskSpace("VVUE 일정 수정 푸시 테스트");console.log(t.spaceId)'));
  if (!Number.isInteger(space)) throw Error('Missing ego lite task space');
  const receiver = (script: string) => ego('const t=await taskSpace('+space+');const p=t.page("p1");'+script);
  let id: number | undefined;
  try {
    await login(page, 'peer');
    const sender = await api(page, '/users', 'GET');
    const couple = await api(page, '/married/info', 'GET');
    const partner = sender.id === couple.first.id ? couple.second : couple.first;
    const settings = new URL('/settings', baseURL).href;
    const actual = await receiver(`await p.goto(${JSON.stringify(settings)});
      await p.waitForFunction(()=>document.querySelector('[role=switch]')?.getAttribute('aria-checked')==='true');
      console.log(await p.evaluate(async()=>{
        const headers={Authorization:localStorage.accessToken,'Content-Type':'application/json'};
        const worker=await navigator.serviceWorker.getRegistration('/device-push/');
        const subscription=await worker?.pushManager.getSubscription();
        if(!subscription)throw Error('Missing device push subscription');
        const registered=await fetch('/back/api/notify/push',{method:'POST',headers,body:JSON.stringify(subscription)});
        if(registered.status!==204)throw Error('Device registration returned '+registered.status);
        return (await (await fetch('/back/api/users',{headers})).json()).id;
      }));`);
    expect(Number(actual)).toBe(partner.id);
    const name = '푸시 확인 '+randomUUID().slice(0,8);
    const updatedName = name+' 변경';
    const date = new Date(Date.now()+7*86400000).toISOString().slice(0,10);
    const data = {scheduleName:name,scheduleDate:date,repeatCycle:'NONREPEAT'};
    id = (await api(page,'/schedules','POST',data)).scheduleId;
    await api(page,'/schedules/'+id,'PUT',{...data,scheduleName:updatedName});
    await receiver(`const name=${JSON.stringify(updatedName)},path=${JSON.stringify('/d-day/'+id)};
      await p.waitForFunction(async({name,path})=>{
        const reg=await navigator.serviceWorker.getRegistration('/device-push/');
        return (await reg.getNotifications()).some(n=>n.body.includes(name)&&n.data?.target===path);
      },{name,path},{timeout:45000});
      const tag=await p.evaluate(async name=>{
        const reg=await navigator.serviceWorker.getRegistration('/device-push/');
        return (await reg.getNotifications()).find(n=>n.body.includes(name)).tag;
      },name);
      await p.cdp('Page.bringToFront');
      await p.click('loc=role:heading[name="설정"]',{label:'수신 창 활성화'});
      const worker=(await t.cdp('Target.getTargets')).targetInfos.find(x=>x.type==='service_worker'&&x.url===new URL('/push-notifications.js',${JSON.stringify(baseURL)}).href);
      if(!worker)throw Error('Received push but could not locate its service worker');
      const {sessionId}=await t.cdp('Target.attachToTarget',{targetId:worker.targetId,flatten:false});
      try{
        const expression="(async()=>{const [notification]=await self.registration.getNotifications({tag:"+JSON.stringify(tag)+"});self.dispatchEvent(new NotificationEvent('notificationclick',{notification}));})()";
        await t.cdp('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression,awaitPromise:true}})});
        await p.waitForFunction(({name,path})=>location.pathname===path&&document.querySelector('h1')?.textContent===name,{name,path},{timeout:20000});
      }finally{await t.cdp('Target.detachFromTarget',{sessionId});}`);
  } finally {
    try { if (id) await api(page,'/schedules/'+id,'DELETE'); }
    finally { if (!process.env.VVUE_EGO_SPACE_ID) await receiver('await t.finish({keep:[]});'); }
  }
});
