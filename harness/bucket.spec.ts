import {expect} from '@playwright/test';
import {test} from './taste.fixtures';
import type {Item} from '../src/apis/bucketApi';

test('둘의 버킷리스트에서 공감 없이 체크하고 날짜를 바꾼다', async({page,api})=>{
  const board={coupleId:api.current.marriedId,today:'2026-12-22',items:[
    {id:3,authorId:2,title:'제주도에서 일출 보기',completedOn:null,version:0},
    {id:2,authorId:1,title:'같이 도자기 만들기',completedOn:null,version:0},
    {id:1,authorId:2,title:'커플 잠옷 사기',completedOn:'2026-11-24',version:0},
  ] as Item[]};
  await page.route('**/back/api/bucket**',route=>{
    const r=route.request(),url=new URL(r.url());
    const row=board.items.find(w=>w.id===Number(url.pathname.split('/')[4]));
    if(r.method()==='POST')board.items.unshift({id:4,title:r.postDataJSON().title,authorId:1,completedOn:null,version:0});
    if(row && r.method()==='PUT'){
      const data=r.postDataJSON();
      if(data.title)row.title=data.title;
      else row.completedOn=data.done?data.day||board.today:null;
      row.version++;
    }
    if(row && r.method()==='DELETE')board.items.splice(board.items.indexOf(row),1);
    return route.fulfill({json:board});
  });
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
  await page.goto('/myvvue');
  await page.getByRole('link',{name:/우리의 버킷리스트.*2개/}).click();
  await expect(page.getByText('제주도에서 일출 보기')).toBeVisible();
  await expect(page.getByText('나도!')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'제주도에서 일출 보기 더보기'})).toHaveCount(0);
  if(process.env.BUCKET_PREVIEW)await page.screenshot({path:process.env.BUCKET_PREVIEW,style:'nextjs-portal { display: none }'});
  await click('항목 추가');
  await page.getByLabel('하고 싶은 일').fill('   ');
  await expect(page.getByRole('button',{name:'추가하기',exact:true})).toBeDisabled();
  await page.getByLabel('하고 싶은 일').fill('밤바다 보기');
  await click('추가하기');
  await click('밤바다 보기 더보기');
  await click('수정하기');
  await page.getByLabel('하고 싶은 일').fill('겨울 바다');
  await click('저장하기');
  await click('제주도에서 일출 보기 완료');
  await click('제주도에서 일출 보기 함께한 날 수정 2026-12-22');
  await page.locator('dialog input').fill('2026-12-01');
  await click('저장하기');
  await expect(page.getByText('2026.12.01')).toBeVisible();
  await click('제주도에서 일출 보기 완료 취소');
  await click('겨울 바다 더보기');
  await click('지우기');
  await page.locator('dialog').getByRole('button',{name:'지우기'}).click();
  await expect(page.getByText('겨울 바다')).toHaveCount(0);
  await page.setViewportSize({width:320,height:640});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
test('연결 전에는 공유 목록 대신 초대 안내',async({api,page})=>{
  api.paired=false;
  await page.goto('/myvvue/bucket');
  await expect(page.getByRole('link',{name:'상대방 초대하기'})).toBeVisible();
  await expect(page.getByRole('button',{name:'항목 추가'})).toHaveCount(0);
});
