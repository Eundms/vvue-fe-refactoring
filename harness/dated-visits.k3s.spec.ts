import {devices,expect,test} from '@playwright/test';
import {api,login} from './k3sAccounts';
import {randomUUID} from 'node:crypto';
test.use({...devices['iPhone 13'],defaultBrowserType:'chromium',serviceWorkers:'block'});
test('상세에서 회차 장소를 최신 순서와 주소로 가져와 저장한다',async({page})=>{
 await login(page,'sky');
 const name='회차 장소 QA '+randomUUID().slice(0,8);
 const first='2025-01-15',date='2025-02-15';
 const a={name:'코엑스 아쿠아리움',address:'서울 강남구 삼성동 159',kakaoPlaceId:'12860036',lat:37.513409385014874,lng:127.05848344600409};
 const b={name:'경복궁',address:'서울 종로구 세종로 1-1',kakaoPlaceId:'18619553',lat:37.577613288258206,lng:126.97689786832184};
 let id:number|undefined,mid:number|undefined;
 try{
   id=(await api(page,'/schedules','POST',{scheduleName:name,scheduleDate:first,repeatCycle:'MONTHLY',plannedStops:[a,b]})).scheduleId;
   await page.goto('/d-day/'+id+'?date='+date);
   const link=page.locator('main header').getByRole('link',{name:'추억 남기기'});
   await expect(link).toBeVisible();await link.click();
   const place=(i:number)=>page.getByRole('textbox',{name:'방문 장소 '+i,exact:true});
   await expect(place(1)).toHaveValue('');
   expect((await api(page,'/schedules/'+id+'/visits/'+date,'GET')).plannedStops).toEqual([]);
   await api(page,'/schedules/'+id+'/visits/'+date,'PUT',{plannedStops:[b,a]});
   await page.goBack();await expect(link).toBeVisible();
   await expect(page.locator('main ol li').first()).toContainText(b.name);
   await link.click();await expect(place(1)).toHaveValue(b.name);await expect(place(2)).toHaveValue(a.name);
   await expect(page.getByText(b.address,{exact:true})).toBeVisible();
   await page.getByRole('textbox',{name:'이곳에서의 추억'}).first().fill(name);
   const request=page.waitForRequest(r=>r.method()==='POST'&&new URL(r.url()).pathname.endsWith('/api/memory'));
   await page.getByRole('button',{name:'저장하기',exact:true}).click();
   const payload=(await request).postDataJSON();
   expect(payload.scheduleDate).toBe(date);
   expect(payload.placeMemories[0].place).toMatchObject({id:b.kakaoPlaceId,place_name:b.name,address_name:b.address,x:String(b.lng),y:String(b.lat)});
   await expect(page).toHaveURL(/\/memory\/\d+$/);
   mid=Number(new URL(page.url()).pathname.split('/').pop());
   const record=await api(page,'/memory/'+mid,'GET');
   expect(record.scheduleInfo.date).toBe(date);
   expect(record.placeMemories[0].place).toMatchObject({id:b.kakaoPlaceId,placeName:b.name,addressName:b.address});
   expect((await api(page,'/schedules/'+id+'/visits/'+first,'GET')).plannedStops.map((s:any)=>s.name)).toEqual([a.name,b.name]);
 }finally{
   if(mid)await api(page,'/memory/'+mid,'DELETE');
   if(id)await api(page,'/schedules/'+id,'DELETE');
 }
});
