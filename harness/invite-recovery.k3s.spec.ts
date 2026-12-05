import {expect, test} from '@playwright/test';
import {login} from './k3sAccounts';

test('초대에서 다른 브라우저로 이메일을 열 때의 복귀 방법을 안내한다', async ({page}) => {
  await page.goto('/invite#test-invitation');
  await expect(page.getByText(/처음 받은 초대 링크를 다시 열어 주세요/)).toBeVisible();
  await expect(page.getByRole('button', {name:'로그인 또는 회원가입'})).toBeEnabled();
});

test('취소된 초대에서 인증 화면을 거치지 않고 홈으로 돌아간다', async ({page}) => {
  await login(page, 'sky');
  await page.route('**/landing/stage', route => route.fulfill({json:{stage:'authed'}}));
  await page.route('**/invites/preview', route => route.fulfill({status:410, json:{state:'cancelled'}}));
  await page.goto('/invite#cancelled-invitation');
  await expect(page.getByText(/보낸 사람이 초대를 취소했어요/)).toBeVisible();
  await expect(page.getByRole('button', {name:'초대 수락하기'})).toHaveCount(0);
  const visited: string[] = [];
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) visited.push(new URL(frame.url()).pathname);
  });
  await page.getByRole('button', {name:'홈으로', exact:true}).last().click();
  await expect(page).toHaveURL(/\/main$/);
  expect(visited).not.toContain('/auth');
  expect(await page.evaluate(() => localStorage.getItem('vvue.pendingInvite'))).toBeNull();
});
