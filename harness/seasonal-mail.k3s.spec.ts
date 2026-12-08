import {test, expect, type Page} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';

// Only the disposable QA pod, with its own emptyDir MySQL, accepts this fixture.
function fixture(sql:string) {
  return execFileSync('docker',['exec','-i','k3d-vvue-server-0','kubectl','-n','vvue','exec','-i','kan65-mail-qa',
    '-c','mysql','--','sh','-c','MYSQL_PWD="$MYSQL_PASSWORD" exec mysql -N -B -u "$MYSQL_USER" vvue'],
    {input:sql,encoding:'utf8'}).trim();
}
async function signIn(page:Page, name:string) {
  const prefix='VVUE_TEST_'+name.toUpperCase();
  const password=process.env[prefix+'_PASSWORD'] ?? await readFile(join(homedir(),'.vvue-local',name+'-demo-password'),'utf8');
  await page.goto('/auth');
  await page.getByRole('button',{name:'VVUE 계정으로 로그인'}).click();
  await page.locator('#username').fill(process.env[prefix+'_USERNAME'] ?? 'vvue-'+name+'-demo');
  await page.locator('#password').fill(password.trim());
  await page.locator('#kc-login').click();
  await page.waitForFunction(()=>Number(localStorage.getItem('userId'))>0);
  return Number(await page.evaluate(()=>localStorage.getItem('userId')));
}

test('두 사람의 시즌 편지 발송·잠금·개봉·개인 보관',async({browser,baseURL},testInfo)=>{
  test.skip(process.env.VVUE_MAIL_QA!=='1','전용 K3s 테스트 파드에서 실행');
  const options={baseURL,viewport:{width:390,height:844},serviceWorkers:'block' as const,extraHTTPHeaders:{'X-VVUE-Mail-QA':'local'}};
  const a=await browser.newContext(options), b=await browser.newContext(options);
  let occurrence=0;
  try {
    const sky=await a.newPage(),sea=await b.newPage();
    const sender=await signIn(sky,'sky'),receiver=await signIn(sea,'sea');
    expect(sender).not.toBe(receiver);
    fixture(`update user set nickname=if(id=${sender},'하늘','바다'),gender='MALE',birthday='2000-01-01' where id in (${sender},${receiver});
      insert into married(first_id,second_id,married_day) values(${sender},${receiver},'2020-01-01')
      on duplicate key update married_day=values(married_day);`);
    const couple=Number(fixture(`select id from married where first_id=${sender} and second_id=${receiver}`));
    const now=Date.now();
    occurrence=Number(fixture(`insert into event_occurrence(campaign_id,scope_id,reference_date,banner_starts_at,banner_ends_at,submission_starts_at,submission_ends_at,opens_at)
      select id,${couple},'2099-12-25',${now-1000},${now+3600000},${now-1000},${now+600000},${now+600000}
      from event_campaign where code='christmas-letter';select last_insert_id();`));
    await sky.goto('/main');
    const picker=sky.getByRole('combobox',{name:'편지 이벤트 선택'});
    await sky.getByRole('link',{name:'편지 쓰기',exact:true}).waitFor();
    if(await picker.count()) await picker.selectOption(String(occurrence));
    await sky.getByRole('link',{name:'편지 쓰기',exact:true}).click();
    await expect(sky).toHaveURL(new RegExp('occurrenceId='+occurrence+'$'));
    await sky.getByLabel('크리스마스 편지',{exact:true}).fill('첫눈을 같이 봐서 좋았어');
    await sky.getByRole('button',{name:'편지 보내기'}).click();
    await expect(sky.getByText('첫눈을 같이 봐서 좋았어')).toBeVisible();
    await sea.goto('/myvvue');
    await sea.getByRole('link',{name:'내 편지함, 새 편지 도착'}).click();
    await sea.getByRole('link',{name:/크리스마스 편지/}).first().click();
    await expect(sea.getByText(/0시에 열려요/)).toBeVisible();
    await expect(sea.getByText('첫눈을 같이 봐서 좋았어')).toHaveCount(0);
    const detailUrl=sea.url();
    await sea.goto('/notification');
    await sea.getByRole('link',{name:/편지가 도착했어요/}).first().click();
    await expect(sea).toHaveURL(detailUrl);
    await expect(sea.getByText(/0시에 열려요/)).toBeVisible();
    fixture(`update event_occurrence set opens_at=${Date.now()-1000}, submission_ends_at=${Date.now()-1000} where id=${occurrence};`);
    await sea.goto('/myvvue');
    await expect(sea.getByRole('link',{name:'내 편지함',exact:true})).toBeVisible();
    await sea.screenshot({path:testInfo.outputPath('profile-mail-entry.png')});
    await sea.getByRole('link',{name:'내 편지함',exact:true}).click();
    await expect(sea.getByRole('link',{name:/열어보기/})).toBeVisible();
    await expect(sea.getByRole('link',{name:'나의쀼',exact:true})).toHaveAttribute('aria-current','page');
    await sea.screenshot({path:testInfo.outputPath('inbox.png')});
    await sea.getByRole('link',{name:/열어보기/}).click();
    await sea.getByRole('button',{name:'봉투 열기'}).click();
    await expect(sea.getByText('첫눈을 같이 봐서 좋았어')).toBeVisible();
    await sea.goto('/myvvue');
    await expect(sea.getByRole('link',{name:'내 편지함'})).toBeVisible();
    await sky.goto('/myvvue/letters?box=sent');
    await expect(sky.getByRole('link',{name:/크리스마스 편지/}).first()).toBeVisible();
    fixture(`delete from married where id=${couple};`);
    await sea.goto('/myvvue');
    await sea.getByRole('link',{name:'내 편지함'}).click();
    await sea.getByRole('link',{name:/읽음/}).first().click();
    await expect(sea.getByText('첫눈을 같이 봐서 좋았어')).toBeVisible();
  } finally {
    if(occurrence) fixture(`delete from event_letter where occurrence_id=${occurrence};delete from event_occurrence where id=${occurrence};`);
    await a.close();await b.close();
  }
});
