import {devices,expect,test} from '@playwright/test';
import {api,login} from './k3sAccounts';

test.use({...devices['Pixel 7'],defaultBrowserType:'chromium',serviceWorkers:'block'});
test('안드로이드 추억 작성 하단이 화면 높이에 맞춰 배치된다',async({page})=>{
  await login(page,'sky');
  const date='2026-12-02';
  const {scheduleId}=await api(page,'/schedules','POST',{scheduleName:'모바일 작성 화면 QA',scheduleDate:date,repeatCycle:'NONREPEAT'});
  try {
    await page.goto('/memory/create?scheduleId='+scheduleId+'&scheduleDate='+date);
    const note=page.getByRole('textbox',{name:'하루를 돌아보며'});
    await note.fill('오늘의 기억');
    const status=page.getByText('이 기기에 임시저장했어요.',{exact:true});
    const toggle=page.getByRole('switch',{name:'둘 다 쓰고 열어보기'});
    const save=page.getByRole('button',{name:'저장하기',exact:true});
    for(const height of [720,460,720]){
      await page.setViewportSize({width:393,height});
      await page.locator('#createMemory').evaluate(form=>{const scroller=form.closest('.vvue-scroll')!;scroller.scrollTop=scroller.scrollHeight;});
      await expect(status).toBeInViewport({ratio:1});
      const [a,b,c]=await Promise.all([toggle.boundingBox(),status.boundingBox(),save.boundingBox()]);
      console.log('화면 높이',height,'문구와 버튼 간격',Math.round(c!.y-b!.y-b!.height),'버튼 아래',Math.round(height-c!.y-c!.height));
      expect(b!.y).toBeGreaterThan(a!.y+a!.height);
      expect(c!.y-b!.y-b!.height).toBeGreaterThanOrEqual(16);
      expect(height-c!.y-c!.height).toBeLessThanOrEqual(24);
      expect(height-c!.y-c!.height).toBeGreaterThanOrEqual(0);
    }
    if(process.env.VVUE_FOOTER_CAPTURE) await page.screenshot({path:process.env.VVUE_FOOTER_CAPTURE});
  } finally { await api(page,'/schedules/'+scheduleId,'DELETE'); }
});
