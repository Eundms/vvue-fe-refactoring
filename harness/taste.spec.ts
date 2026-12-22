import {expect, type Page} from '@playwright/test';
import {answer, currentPath, myNote, questions, test, theirNote} from './taste.fixtures';

const button = (page: Page, name: string) => page.getByRole('button', {name, exact: true});
const link = (page: Page, name: string) => page.getByRole('link', {name, exact: true});
const save = (page: Page) => button(page, '답 남기기');
const note = (page: Page) => page.getByRole('textbox', {name: '한마디 (선택)'});
const card = (page: Page) => page.getByRole('link', {name: /둘의 답 보기/});
const waiting = '구름도 답하면 둘의 답이 열려요';
const rank = ['Q088-D', 'Q088-C', 'Q088-A'];

async function checkWidth(page: Page) {
  const width = page.viewportSize()!.width;
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
}

test('KAN-144 질문을 닫으면 같은 탭에서 다시 뜨지 않고 읽은 알림으로 다시 열린다', async ({page, api}) => {
  await page.goto('/main');
  const popup = page.getByRole('dialog', {name: questions.Q088.prompt});
  await expect(popup.getByText('둘만의 질문', {exact: true})).toBeVisible();
  await expect(popup.getByRole('link', {name: '답하러 가기'})).toHaveAttribute('href', currentPath);
  await popup.getByRole('button', {name: '닫기'}).click();
  await expect(popup).toBeHidden();
  const refreshed = page.waitForResponse('**/taste/rounds/current');
  await page.reload();
  await refreshed;
  await expect(link(page, '우리 기념일 보기')).toBeVisible();
  await expect(popup).toBeHidden();
  await link(page, '내 알림').click();
  const item = page.getByRole('link').filter({hasText: questions.Q088.prompt});
  await expect(item.getByText(questions.Q088.prompt, {exact: true})).toHaveCount(1);
  await expect(item).not.toContainText('둘만의 질문');
  await expect(item).toContainText('읽지 않음');
  await item.click();
  await expect(save(page)).toBeDisabled();
  await expect(page).toHaveURL(currentPath);
  await expect.poll(() => api.read).toBe(true);
  await button(page, '뒤로 가기').click();
  await expect(item).toBeVisible();
  await expect(item).not.toContainText('읽지 않음');
});

test('KAN-219 수신한 질문은 앱 안에서도 질문 문장만 한 번 표시한다', async ({page, api}) => {
  await page.goto('/myvvue');
  await expect(link(page, '상대방 프로필 보기')).toBeVisible();
  await page.route('**/back/api/notify/stream*', route => route.fulfill({
    contentType: 'text/event-stream', body: 'event: inbox\ndata: 8\n\nevent: inbox\ndata: 9\n\nevent: inbox\ndata: 9\n\n',
  }));
  await page.evaluate(() => {
    localStorage.setItem('accessToken', 'fixture-only');
    window.dispatchEvent(new Event('storage'));
  });
  await expect(page.getByText(api.current.question.prompt, {exact:true})).toBeVisible();
  await expect(page.getByText('새 알림이 도착했어요.')).toHaveCount(0);
});

test('KAN-144 푸시를 꺼도 알림은 남고 열 수 있는 편지가 홈에서 우선한다', async ({page, api}) => {
  api.letter = true;
  await page.goto('/settings');
  const toggle = page.getByRole('switch', {name: '둘만의 질문 푸시'});
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  expect(api.settings.tastePushEnabled).toBe(false);
  await expect(page.getByRole('switch', {name: '편지 도착 푸시'})).toBeChecked();
  const loaded = page.waitForResponse('**/taste/rounds/current');
  await page.goto('/main');
  await loaded;
  await expect(page.getByRole('link', {name: /봉투 열기|편지 열어보기/})).toBeVisible();
  await expect(page.getByRole('dialog', {name: questions.Q088.prompt})).toBeHidden();
  await link(page, '내 알림').click();
  await expect(page.getByText(questions.Q088.prompt)).toBeVisible();
});

test('KAN-144 KAN-145 홈과 알림에서 고른 순위와 한마디를 복원하고 둘째 답 알림으로 공개한다', async ({page, api}) => {
  await page.setViewportSize({width: 320, height: 700});
  await page.goto('/main');
  await link(page, '답하러 가기').click();
  await expect(save(page)).toBeDisabled();
  await checkWidth(page);
  await page.getByRole('button', {name: /이동하기 좋은 위치/}).click();
  await page.getByRole('button', {name: /조용한 방/}).click();
  await button(page, '조용한 방 순위 올리기').click();
  await note(page).fill(myNote);
  await expect(save(page)).toBeDisabled();
  await button(page, '뒤로 가기').click();
  await link(page, '이어서 답하기').click();
  await expect(note(page)).toHaveValue(myNote);
  await page.getByRole('button', {name: /침대와 침구/}).click();
  await page.goto('/notification');
  const item = page.getByRole('link').filter({hasText: questions.Q088.prompt});
  await expect(item).toContainText('이어서 답하기');
  await expect(item).not.toContainText(myNote);
  await item.click();
  await expect(page).toHaveURL(currentPath);
  await expect(note(page)).toHaveValue(myNote);
  await page.reload();
  await expect(note(page)).toHaveValue(myNote);
  for (const label of ['1위 조용한 방', '2위 이동하기 좋은 위치', '3위 침대와 침구']) {
    const name = new RegExp('^' + label.replace('위 ', '\\s*위\\s*') + '$');
    await expect(page.getByRole('button', {name})).toHaveAttribute('aria-pressed', 'true');
  }
  await save(page).click();
  await expect(page.getByText(waiting)).toBeVisible();
  expect(api.answerWrites).toEqual([{choiceIds: rank, body: '', note: myNote}]);
  await expect(page.getByText(myNote)).toBeVisible();
  await expect(page.getByText(theirNote)).toHaveCount(0);
  await expect(link(page, '구름의 취향 노트 보기')).toHaveCount(0);
  await expect(button(page, '내 답 수정하기')).toBeVisible();

  // Let NotificationStream consume an intercepted SSE response, as it would for an inbox update.
  api.reveal();
  await page.route('**/back/api/notify/stream*', route => route.fulfill({
    contentType: 'text/event-stream', body: 'event: inbox\ndata: 10\n\n',
  }));
  await page.evaluate(() => {
    localStorage.setItem('accessToken', 'fixture-only');
    window.dispatchEvent(new Event('storage'));
  });
  await expect(page.getByText(theirNote)).toBeVisible();
  await expect(page.getByText(myNote)).toBeVisible();
  await expect(button(page, '내 답 수정하기')).toHaveCount(0);
  await expect(link(page, '구름의 취향 노트 보기')).toHaveAttribute('href', /\/taste-note\/partner/);
  await expect(link(page, '내 취향 노트 보기')).toHaveAttribute('href', /\/taste-note\/me/);
  await checkWidth(page);
});

test('KAN-145 주관식 공백을 막고 저장 실패 후 줄바꿈을 유지해 다시 제출한다', async ({page, api}) => {
  api.current.question = questions['Q114'];
  api.failNextSave = true;
  await page.goto(currentPath);
  const input = page.getByRole('textbox', {name: questions.Q114.prompt});
  await expect(note(page)).toHaveCount(0);
  await input.fill('   ');
  await expect(save(page)).toBeDisabled();
  const body = '아니 근데\n정말이야?';
  await input.fill(body);
  await save(page).click();
  await expect(page.getByRole('alert').filter({hasText: '저장하지 못했어요'})).toBeVisible();
  await expect(input).toHaveValue(body);
  await save(page).click();
  await expect(page.getByText(waiting)).toBeVisible();
  expect(api.answerWrites).toEqual(Array(2).fill({body, note: '', choiceIds: []}));
});

test('KAN-145 직접 쓴 답으로 전환하면 앞서 고른 보기를 전송하지 않는다', async ({page, api}) => {
  api.current.question = questions['Q001'];
  await page.goto(currentPath);
  await page.getByRole('button', {name: /공원 산책/}).click();
  await page.getByRole('button', {name: /직접 쓰기/}).click();
  await expect(save(page)).toBeDisabled();
  await page.getByRole('textbox', {name: '직접 쓴 답'}).fill('둘이 도예 체험');
  await save(page).click();
  await expect(page.getByText(waiting)).toBeVisible();
  expect(api.answerWrites).toEqual([{choiceIds: [], body: '둘이 도예 체험', note: ''}]);
});

test('KAN-145 복수 선택은 순위를 매기지 않고 최대 두 개만 받는다', async ({page, api}) => {
  api.current.question = questions['Q140'];
  await page.goto(currentPath);
  await page.getByRole('button', {name: /예약하기/}).click();
  await page.getByRole('button', {name: /날짜 맞추기/}).click();
  await expect(page.getByRole('button', {name: /장소 찾기/})).toBeDisabled();
  await expect(page.getByRole('button', {name: /순위/})).toHaveCount(0);
  await save(page).click();
  await expect(page.getByText(waiting)).toBeVisible();
  expect(api.answerWrites).toEqual([{choiceIds: ['Q140-A', 'Q140-C'], body: '', note: ''}]);
});

test('KAN-145 5단계 선택은 단계에 해당하는 문구를 보여 준다', async ({page, api}) => {
  api.current.question = questions['Q105'];
  await page.goto(currentPath);
  await button(page, '4단계 오전과 오후 한 곳씩').click();
  await expect(page.getByText(/오전과 오후 한 곳씩/)).toBeVisible();
  await save(page).click();
  await expect(page.getByText(waiting)).toBeVisible();
  await expect(page.getByText('오전과 오후 한 곳씩')).toBeVisible();
  expect(api.answerWrites).toEqual([{choiceIds: ['Q105-D'], note: '', body: ''}]);
});

test('KAN-146 두 프로필의 노트가 분리되고 둘의 답에서 돌아오면 검색어와 읽던 장이 남는다', async ({page, api}) => {
  api.current.myAnswer = answer(rank, myNote);
  api.reveal();
  await page.goto('/myvvue');
  await link(page, '상대방 프로필 보기').click();
  const partnerBook = link(page, '구름의 취향 노트 보기');
  await expect(partnerBook).toHaveAttribute('href', '/taste-note/partner');
  await expect(page.getByRole('button', {name: /수정/})).toHaveCount(0);
  await expect(link(page, '프로필 수정')).toHaveCount(0);
  await partnerBook.click();
  await expect(card(page)).toContainText(theirNote);
  await expect(card(page)).not.toContainText(myNote);
  await button(page, '취향 찾기').click();
  const search = page.getByRole('searchbox', {name: '취향 검색'});
  await search.fill(myNote);
  await expect(page.getByText('이 단어가 담긴 답은 아직 없어요.')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await button(page, '검색어 지우기').click();
  await expect(card(page)).toContainText(theirNote);
  await search.fill('공원 산책');
  await expect(card(page)).toContainText('붕어빵도 사 먹자.');
  await expect(button(page, '다음 기록')).toHaveCount(0);
  await search.fill('붕어빵');
  await button(page, '다음 기록').click();
  await expect(card(page)).toContainText('붕어빵 한 입만!');
  await checkWidth(page);
  await card(page).click();
  await expect(page.getByText(questions.Q114.prompt)).toBeVisible();
  await expect(page.getByText('맛있겠다!')).toBeVisible();
  await expect(page.getByText('붕어빵 한 입만!')).toBeVisible();
  await button(page, '취향 노트로 돌아가기').click();
  await expect(search).toHaveValue('붕어빵');
  await expect(card(page)).toContainText('붕어빵 한 입만!');
  await button(page, '뒤로 가기').click();
  await expect(partnerBook).toBeVisible();
  await link(page, '나의쀼로 돌아가기').click();
  await link(page, '내 프로필 보기').click();
  await link(page, '내 취향 노트 보기').click();
  await expect(card(page)).toContainText(myNote);
  await expect(card(page)).not.toContainText(theirNote);
  await button(page, '뒤로 가기').click();
  await expect(link(page, '프로필 수정')).toBeVisible();
});

test('KAN-145 KAN-146 공개 후 삭제하면 내 노트에서만 사라진다', async ({page, api}) => {
  api.archive = [];
  api.current.myAnswer = answer(rank, myNote);
  api.reveal();
  await page.goto(currentPath);
  await button(page, '내 답 삭제하기').click();
  await button(page, '삭제하기').click();
  await expect(page.getByText('삭제한 답이에요')).toBeVisible();
  await expect(page.getByText(myNote)).toHaveCount(0);
  await expect(page.getByText(theirNote)).toBeVisible();
  await page.goto('/taste-note/me');
  await expect(page.getByText('둘이 답한 질문이 여기에 쌓여요')).toBeVisible();
  await page.goto('/taste-note/partner');
  await expect(card(page)).toContainText(theirNote);
});

test('KAN-146 연결 전에는 내 프로필에 노트가 없고 예전 질문 링크도 열리지 않는다', async ({page, api}) => {
  api.paired = false;
  await page.goto('/myvvue/profile');
  await expect(link(page, '프로필 수정')).toBeVisible();
  await expect(link(page, '내 취향 노트 보기')).toHaveCount(0);
  await page.goto(currentPath);
  await expect(page.getByText('상대방과 연결하면 사용할 수 있어요.')).toBeVisible();
  await expect(page.getByText(questions.Q088.prompt)).toHaveCount(0);
});

test('KAN-147 취소는 반영하지 않고 상태메시지, 생일, 닉네임을 하나씩 저장한다', async ({page, api}) => {
  await page.goto('/myvvue/profile');
  const editProfile = link(page, '프로필 수정');
  await expect(editProfile).toHaveText('');
  await expect(editProfile.locator('svg')).toBeVisible();
  const photo = await page.getByRole('img', {name: '내 프로필 사진'}).boundingBox();
  const edit = await editProfile.boundingBox();
  expect(edit!.width).toBeGreaterThanOrEqual(44);
  expect(edit!.height).toBeGreaterThanOrEqual(44);
  expect(edit!.x + edit!.width).toBeCloseTo(photo!.x + photo!.width, 0);
  expect(edit!.y + edit!.height).toBeCloseTo(photo!.y + photo!.height, 0);
  const editStatus = button(page, '상태메시지 수정');
  const status = page.getByRole('textbox', {name: '한 줄 상태메시지'});
  await editStatus.click();
  await status.fill('취소한 메시지');
  await button(page, '취소').click();
  await expect(page.getByText('바다가 좋아')).toBeVisible();
  expect(api.profileWrites).toEqual([]);
  await editStatus.click();
  await expect(status).toHaveValue('바다가 좋아');
  await status.fill('산책 가자');
  await button(page, '저장하기').click();
  await expect(page.getByText('산책 가자')).toBeVisible();
  await expect(page.locator('time')).toHaveAttribute('datetime', '1995-05-10');
  await button(page, '생일 수정').click();
  await page.getByRole('dialog').getByText('17', {exact: true}).click();
  await button(page, '저장하기').click();
  await expect(page.locator('time')).toHaveAttribute('datetime', '1995-05-17');
  await expect(page.getByText('산책 가자')).toBeVisible();
  await editProfile.click();
  await page.getByRole('textbox', {name: '닉네임'}).fill('잔물결');
  await expect(page.getByText(/생일|상태메시지/)).toHaveCount(0);
  await button(page, '저장하기').click();
  await expect(page.getByText('잔물결')).toBeVisible();
  expect(api.profileWrites).toEqual([{statusMessage: '산책 가자'}, {birthday: '1995-05-17'}, {nickname: '잔물결'}]);
});

test('KAN-145 상대가 답하면 작성 중이던 수정본을 지우고 마지막 제출본만 보여 준다', async ({page, api}) => {
  api.current.myAnswer = answer(rank, myNote);
  await page.goto(currentPath);
  await button(page, '내 답 수정하기').click();
  await note(page).fill('아직 보내지 않은 글');
  await page.goto('/notification');
  const original = page.getByRole('link').filter({hasText: questions.Q088.prompt});
  await expect(original).toContainText('이어서 수정하기');
  await original.click();
  await expect(note(page)).toHaveValue('아직 보내지 않은 글');
  api.reveal();
  await page.goto('/notification');
  const reveal = page.getByRole('link').filter({hasText: '구름도 답했어요'});
  await expect(reveal).toBeVisible();
  await expect(original).not.toContainText('이어서 수정하기');
  await expect(reveal).not.toContainText('이어서 수정하기');
  await expect.poll(() => page.evaluate(() =>
    Object.keys(sessionStorage).filter(key => key.startsWith('vvue:taste:draft:')))).toEqual([]);
  await reveal.click();
  await expect(page.getByText(myNote)).toBeVisible();
  await expect(page.getByText(theirNote)).toBeVisible();
  await expect(page.getByText('아직 보내지 않은 글')).toHaveCount(0);
  expect(api.answerWrites).toEqual([]);
});

test('KAN-158 알림 오류에서 다시 시도하면 작성 중이던 답을 연다', async ({page, api}) => {
  await page.goto(currentPath);
  await note(page).fill(myNote);
  await page.route(/\/back\/api\/notify\?/, route => route.fulfill({status: 503, json: {}}), {times: 1});
  await page.goto('/notification');
  await expect(page.getByRole('alert').filter({hasText: '알림을 불러오지 못했어요.'})).toBeVisible();
  await button(page, '다시 시도').click();
  await page.getByRole('link').filter({hasText: '이어서 답하기'}).click();
  await expect(note(page)).toHaveValue(myNote);
  expect(api.answerWrites).toEqual([]);
});

test('KAN-164 네트워크 응답이 없으면 입력한 상태메시지와 닉네임을 유지한다', async ({page, api}) => {
  await page.goto('/myvvue/profile');
  const interruptSave = () => page.route('**/back/api/users', route => route.abort('failed'), {times: 1});
  await button(page, '상태메시지 수정').click();
  const status = page.getByRole('textbox', {name: '한 줄 상태메시지'});
  await status.fill('산책 가자');
  await interruptSave();
  await button(page, '저장하기').click();
  await expect(page.getByRole('alert').filter({hasText: '저장하지 못했어요'})).toBeVisible();
  await expect(status).toHaveValue('산책 가자');
  await button(page, '저장하기').click();
  await expect(page.getByText('산책 가자')).toBeVisible();
  await link(page, '프로필 수정').click();
  const nickname = page.getByRole('textbox', {name: '닉네임'});
  await nickname.fill('잔물결');
  await interruptSave();
  await button(page, '저장하기').click();
  await expect(page.getByRole('alert').filter({hasText: '저장하지 못했어요'})).toBeVisible();
  await expect(nickname).toHaveValue('잔물결');
  expect(api.profileWrites).toEqual([{statusMessage: '산책 가자'}]);
});

test('KAN-164 생일에서 막은 미래 날짜를 결혼기념일에서는 선택할 수 있다', async ({page, api}) => {
  api.user.birthday = '2026-12-01';
  await page.goto('/myvvue/profile');
  await button(page, '생일 수정').click();
  const day = page.locator('button.react-calendar__tile').filter({hasText: /^26$/});
  await expect(day).toBeDisabled();
  await button(page, "취소").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.route('**/back/api/married/info', route => route.fulfill({json: {
    id: 7, first: api.user, second: api.spouse, marriedDay: '2026-12-01', picture: null,
  }}));
  await page.goto('/user/marry/info');
  await button(page, '결혼기념일 · 2026-12-01').click();
  await expect(day).toBeEnabled();
  await day.click();
  await expect(button(page, '결혼기념일 · 2026-12-26')).toBeVisible();
});

test('KAN-265 프로필 아래 제목 줄 없이 앨범과 빈 상태를 표시한다', async ({page, api}) => {
  await page.goto('/myvvue');
  await expect(page.getByText('추억 없음', {exact:true})).toBeVisible();
  const heading = page.getByRole('heading', {name:'앨범', exact:true});
  await expect(heading).toHaveCSS('position', 'absolute');
  await expect(heading).toHaveCSS('height', '1px');

  await page.route('**/back/api/memory?*', route => route.fulfill({json:{
    allMemories: [1, 2, 3].map(id => ({
      scheduleMemoryId: id, scheduleName: '산책 '+id, scheduleDate: '2026-12-0'+(4-id),
      pictureUrl: '/back/api/pictures/content/'+id,
    })),
    hasNext: false,
  }}));
  await page.route('**/back/api/pictures/content/*', route => route.fulfill({
    contentType:'image/svg+xml',
    body:'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="#58a"/></svg>',
  }));
  await page.reload();
  const photos = page.getByRole('img', {name:/^산책 /});
  await expect(photos).toHaveCount(3);
  await expect(photos.last()).toHaveCSS('opacity', '1');
  const boxes = await photos.evaluateAll(images => images.map(img => img.getBoundingClientRect().toJSON()));
  for (const box of boxes) {
    expect(box.top).toBe(boxes[0].top);
    expect(Math.abs(box.width-box.height)).toBeLessThan(1);
  }
  expect(boxes[2].right).toBeCloseTo(page.viewportSize()!.width, 0);
});
