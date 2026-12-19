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

for (const hasNote of [true,false]) {
  test(`장소 카드에 별도 작성 버튼 없이 기존 편집 유지 (${hasNote ? '한마디 수정' : '첫 작성'})`, async ({page,browser,baseURL}) => {
    const peer = await browser.newPage({...devices['iPhone 13'],baseURL,serviceWorkers:'block'});
    const scheduleName = '영화 데이트 '+randomUUID().slice(0,8);
    const scheduleDate = '2025-12-06';
    let scheduleId:number|undefined, memoryId:number|undefined;
    try {
      await login(page,'sky');
      await login(peer,'sea');
      scheduleId = (await api(page,'/schedules','POST',{scheduleName,scheduleDate,
        repeatCycle:'NONREPEAT',plannedStops:[]})).scheduleId;
      const visit = {scheduleId,scheduleName,scheduleDate,pictureId:null};
      const places = ['우리 카페','우리 영화관'].map(place_name => ({
        place:{id:'',place_name,x:'',y:''},rating:5,comment:place_name+'에서 함께',pictureIds:[],
      }));
      memoryId = (await api(page,'/memory','POST',{...visit,comment:'즐거운 하루',placeMemories:places})).memoryId;
      if (hasNote) await api(peer,'/memory','POST',{...visit,comment:'내 한마디',placeMemories:[]});
      const url = '/memory/'+memoryId;
      await peer.goto(url);
      const card = peer.getByRole('article',{name:/우리 영화관/});
      await expect(card).toContainText('우리 영화관에서 함께');
      await expect(peer.getByRole('link',{name:'여기에 내 추억 남기기'})).toHaveCount(0);
      const edit = peer.getByRole('link',{name:'내 추억 수정'});
      if (!hasNote) {
        await expect(edit).toHaveCount(0);
        return;
      }
      await edit.click();
      await expect(peer).toHaveURL(url+'/edit');
      const index = 1;
      await expect(peer.getByRole('textbox',{name:'방문 장소 '+(index+1),exact:true})).toHaveValue('우리 영화관');
      const note = peer.getByRole('textbox',{name:'이곳에서의 추억'}).nth(index);
      await expect(note).toBeEmpty();
      await note.fill('다음에도 같이 보자');
      await peer.getByRole('button',{name:'저장하기',exact:true}).click();
      await expect(peer).toHaveURL(url);
      await page.goto(url);
      for (const viewer of [peer,page]) {
        const movie = viewer.getByRole('article',{name:/우리 영화관/});
        await expect(movie).toContainText('우리 영화관에서 함께');
        await expect(movie).toContainText('다음에도 같이 보자');
        await expect(movie.getByRole('link')).toHaveCount(0);
        await expect(viewer.getByRole('article',{name:/우리 카페/})).not.toContainText('다음에도 같이 보자');
        await expect(viewer.getByText('내 한마디',{exact:true})).toBeVisible();
      }
    } finally {
      await peer.close();
      if (memoryId) await api(page,'/memory/'+memoryId,'DELETE');
      if (scheduleId) await api(page,'/schedules/'+scheduleId,'DELETE');
    }
  });
}
