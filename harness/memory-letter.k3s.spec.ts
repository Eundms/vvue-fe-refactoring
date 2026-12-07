import {devices, expect, test} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {api,login} from './k3sAccounts';

test.use({...devices['iPhone 13'],defaultBrowserType:'chromium',serviceWorkers:'block'});

test('같은 반복 일정의 바로 공유와 앨범·지도 편지를 두 계정에서 연다',async ({page,browser,baseURL})=>{
  const peer=await browser.newPage({...devices['iPhone 13'],baseURL,serviceWorkers:'block'});
  const title='편지 '+randomUUID().slice(0,8);
  const place=title+' 서점';
  const notes:number[]=[];
  let scheduleId:number|undefined;
  try {
    await login(page,'sky');
    await login(peer,'sea');
    expect((await api(page,'/users','GET')).id).not.toEqual((await api(peer,'/users','GET')).id);
    scheduleId=(await api(page,'/schedules','POST',{scheduleName:title,scheduleDate:'2025-01-15',
      repeatCycle:'MONTHLY',plannedStops:[{name:place,lat:37.51,lng:127.06}]})).scheduleId;
    for(const [month,entry] of ['direct','album','map'].entries()){
      const date='2025-0'+(month+1)+'-15';
      if (month > 0) await api(page, '/schedules/'+scheduleId+'/visits/'+date, 'PUT',
        {plannedStops:[{name:place,lat:37.51,lng:127.06}]});
      const note=title+' '+entry;
      await page.goto('/memory/create?scheduleId='+scheduleId+'&scheduleDate='+date);
      const toggle=page.getByRole('switch',{name:'둘 다 쓰고 열어보기'});
      await expect(toggle).toBeVisible();
      await expect(toggle).not.toBeChecked();
      if(entry!=='direct') await toggle.check();
      await page.getByRole('textbox',{name:'하루를 돌아보며'}).fill(note);
      await page.getByRole('textbox',{name:'이곳에서의 추억'}).fill(note+' 산책');
      await page.getByLabel('이날의 대표 사진 선택').setInputFiles(join(__dirname,'../public/images/icon-192x192.png'));
      await page.getByRole('button',{name:'저장하기',exact:true}).click();
      await expect(page).toHaveURL(/\/memory\/\d+$/);
      const path=new URL(page.url()).pathname;
      const id=Number(path.split('/').pop());
      notes.push(id);
      const record=await api(peer,path,'GET');
      if(entry==='direct'){
        expect(record.userMemories[0].comment).toBe(note);
        continue;
      }
      expect(record.userMemories).toEqual([]);
      expect(record.placeMemories).toEqual([]);
      expect(record.letterSender).toBeTruthy();
      const own=await api(page,path,'GET');
      const photo=own.userMemories[0].picture.id;
      await expect(api(peer,'/pictures/signed/'+photo,'GET')).rejects.toThrow();
      const findAlbumItem=async (locator:ReturnType<typeof peer.locator>)=>{
        await expect.poll(async()=>{
          if(await locator.count()) return true;
          await peer.locator('.vvue-scroll').last().evaluate(el=>el.scrollTop=el.scrollHeight);
          return false;
        },{timeout:20000}).toBe(true);
      };
      const openAlbum=async()=>{
        await peer.goto('/myvvue');
        const tile=peer.getByRole('button',{name:title+' 잠긴 추억 열기'});
        await findAlbumItem(tile);
        await tile.click();
      };
      const openMap=async()=>{
        await peer.goto('/memory-map');
        await peer.getByRole('searchbox').fill(place);
        await peer.getByRole('list',{name:'최근 방문순 장소'}).getByRole('button').first().click();
        await peer.getByRole('button',{name:new RegExp(date+'.*잠긴 추억 열기')}).click();
      };
      await openAlbum();
      await expect(peer.getByRole('dialog').last()).toContainText(title);
      if(entry==='album' && process.env.VVUE_LETTER_CAPTURE_DIR)
        await peer.getByRole('dialog').last().screenshot({path:join(process.env.VVUE_LETTER_CAPTURE_DIR,'album-letter.png')});
      await peer.getByRole('button',{name:'닫기',exact:true}).click();
      await openMap();
      if(entry==='map' && process.env.VVUE_LETTER_CAPTURE_DIR) {
        await peer.getByRole('dialog').last().screenshot({path:join(process.env.VVUE_LETTER_CAPTURE_DIR,entry+'-letter.png')});
      }
      if(entry==='album') await openAlbum();
      await peer.getByRole('button',{name:'내 한마디 남기기'}).click();
      const submit=peer.getByRole('button',{name:'저장하고 함께 읽기'});
      await expect(submit).toBeDisabled();
      await peer.getByRole('textbox',{name:'하루를 돌아보며'}).fill('나도 기억해 '+entry);
      await submit.click();
      await expect(peer).toHaveURL(new RegExp(path+'$'));
      await expect(peer.getByText(note,{exact:true})).toBeVisible();
      expect((await api(page,path,'GET')).userMemories).toHaveLength(2);
      await peer.goto('/myvvue');
      await findAlbumItem(peer.locator('a[href="'+path+'"]'));
      await peer.goto('/memory-map');
      await peer.getByRole('searchbox').fill(place);
      await peer.getByRole('list',{name:'최근 방문순 장소'}).getByRole('button').first().click();
      await expect(peer.getByText(note+' 산책',{exact:true})).toBeVisible();
    }
  }finally{
    try {for(const id of notes) await api(page,'/memory/'+id,'DELETE');
      if(scheduleId) await api(page,'/schedules/'+scheduleId,'DELETE');
    } finally {await peer.context().close();}
  }
});
