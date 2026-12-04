// Run with node. Use two paired QA accounts and a deployment with Kakao Maps enabled.
const { chromium, devices, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

async function signIn(browser, account) {
  const context = await browser.newContext({
    ...devices['iPhone 13'], baseURL: process.env.VVUE_BASE_URL, timezoneId: 'Asia/Seoul',
  });
  const page = await context.newPage();
  await page.goto('/auth');
  await page.getByRole('button', { name: 'VVUE 계정으로 로그인' }).click();
  await page.locator('#username').fill(account.username);
  await page.locator('#password').fill(account.password);
  await page.locator('#kc-login').click();
  await page.waitForURL('**/main');
  return page;
}

async function main() {
  const accounts = JSON.parse(process.env.VVUE_QA_PAIR);
  if (accounts.length !== 2 || accounts[0].username === accounts[1].username) throw Error('Two distinct paired accounts required');
  const browser = await chromium.launch({ channel: process.env.VVUE_BROWSER_CHANNEL || 'chrome' });
  try {
    const writer = await signIn(browser, accounts[0]);
    const partner = await signIn(browser, accounts[1]);
    const date = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const name = '서울숲 산책 QA ' + randomUUID().slice(0, 8);
    const calendar = '/calendar?date=' + date;
    await writer.goto(calendar);
    await writer.goto('/d-day/create?date=' + date);
    await writer.getByRole('textbox').first().fill(name);
    await writer.getByRole('button', { name: '지도에서 장소 추가' }).click();
    const picker = writer.getByRole('dialog');
    await picker.getByRole('textbox', { name: '장소 검색' }).fill('서울숲');
    await picker.getByRole('button', { name: '검색', exact: true }).click();
    await picker.getByRole('listitem').filter({ has: writer.getByText('서울숲', { exact: true }) })
      .filter({ hasText: '서울 성동구' }).first().getByRole('button').click();
    await picker.getByRole('button', { name: '이 위치로 저장' }).click();
    const saved = writer.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/schedules'));
    await writer.getByRole('button', { name: '저장하기' }).click();
    expect((await saved).ok()).toBeTruthy();

    await partner.goto(calendar);
    const item = partner.getByRole('button').filter({ has: partner.getByText(name, { exact: true }) });
    await item.click();
    await expect(partner.getByRole('heading', { name, exact: true })).toBeVisible();
    const map = partner.getByRole('region', { name: '방문 예정 장소 지도' });
    await expect(map.locator('[aria-label="1번째 장소 서울숲"]').getByText('1', { exact: true })).toBeVisible();
    console.log(name, date, new URL(partner.url()).pathname);
    await partner.goBack();
    // The calendar row's first action beside its title opens the memory form.
    await item.locator('../..').getByRole('button').nth(1).click();
    await partner.waitForURL('**/memory/create?**');
    await expect(partner.getByRole('textbox', { name: '방문 장소 1', exact: true })).toHaveValue('서울숲');
    console.log('PASS: partner map pin and prefilled memory place');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
