import {devices, expect, test} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {api,login} from './k3sAccounts';

test.use({...devices['iPhone 13'],defaultBrowserType:'chromium',serviceWorkers:'block'});

test('앨범은 방문 최신순이며 가로·세로 사진을 정사각형으로 표시한다',async ({page})=>{
  const prefix='앨범 '+randomUUID().slice(0,8);
  const schedules:number[]=[], memories:number[]=[];
  await login(page,'sky');
  try {
    for(const [i,date] of ['2026-12-06','2026-12-01'].entries()){
      const {scheduleId}=await api(page,'/schedules','POST',{scheduleName:prefix+i,scheduleDate:date,repeatCycle:'NONREPEAT',plannedStops:[{name:prefix}]});
      schedules.push(scheduleId);
      await page.goto('/memory/create?scheduleId='+scheduleId+'&scheduleDate='+date);
      const encoded=await page.evaluate(index=>{
        const canvas=document.createElement('canvas');
        canvas.width=index ? 160 : 480;
        canvas.height=index ? 480 : 160;
        const ctx=canvas.getContext('2d')!;
        ctx.fillStyle='#699bc5'; ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle='#ab795d'; ctx.fillRect(canvas.width/3,canvas.height/3,canvas.width/3,canvas.height/3);
        return canvas.toDataURL('image/png').split(',')[1];
      },i);
      await page.getByLabel('이날의 대표 사진 선택').setInputFiles({name:'album.png',mimeType:'image/png',buffer:Buffer.from(encoded,'base64')});
      await page.getByRole('textbox',{name:'하루를 돌아보며'}).fill(prefix);
      await page.getByRole('textbox',{name:'이곳에서의 추억'}).fill(prefix+' 산책');
      await page.getByRole('button',{name:'저장하기',exact:true}).click();
      await expect(page).toHaveURL(/\/memory\/\d+$/);
      memories.push(Number(new URL(page.url()).pathname.split('/').pop()));
    }
    await page.goto('/myvvue');
    const photos=page.getByRole('img',{name:new RegExp('^'+prefix)});
    await expect.poll(async()=>{
      if(await photos.count()===2) return true;
      await page.locator('.vvue-scroll').last().evaluate(el=>el.scrollTop=el.scrollHeight);
      return false;
    }).toBe(true);
    for(const [i,id] of memories.entries()){
      const image=photos.nth(i);
      await expect(image).toHaveAttribute('alt',prefix+i);
      await expect(image.locator('..')).toHaveAttribute('href','/memory/'+id);
      await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      const metrics=await image.evaluate(el=>{
        const img=el as HTMLImageElement,box=img.getBoundingClientRect();
        return {delta:Math.abs(box.width-box.height),fit:getComputedStyle(img).objectFit,ratio:img.naturalWidth/img.naturalHeight};
      });
      expect(metrics.delta).toBeLessThanOrEqual(1);
      expect(metrics.fit).toBe('cover');
      if(i===0) expect(metrics.ratio).toBeGreaterThan(1); else expect(metrics.ratio).toBeLessThan(1);
    }
  } finally {
    for(const id of memories) await api(page,'/memory/'+id,'DELETE');
    for(const id of schedules) await api(page,'/schedules/'+id,'DELETE');
  }
});
