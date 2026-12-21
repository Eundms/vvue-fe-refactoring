import {test, expect} from '@playwright/test';

const date = '2027-02-20';
const special = 'rgb(0, 107, 255)';
const shared = 'rgb(255, 179, 0)';
const sky = 'rgb(54, 183, 230)';
const pink = 'rgb(250, 123, 164)';
const schedules = [
  {scheduleName: '우리 500일', dateType: 'ANNIVERSARY'},
  {scheduleName: '바다 생일', dateType: 'BIRTHDAY', repeatCycle: 'YEARLY'},
  {scheduleName: '가족과 함께하는 주말 점심 모임과 할머니 생신 선물 고르기', startTime: '12:00', endTime: '13:00'},
  {scheduleName: '필라테스', ownerSlot: 1, personalOwnerId: 11, ownerNickname: '하늘', startTime: '15:30'},
  {scheduleName: '친구들과 저녁 약속', ownerSlot: 2, personalOwnerId: 22, ownerNickname: '바다', startTime: '19:00'},
].map((fields, i) => ({
  id: i + 1, curDate: date, scheduleDate: date, dateType: 'NORMAL', ownerSlot: 0,
  repeatCycle: 'NONREPEAT', ...fields,
}));

for (const width of [360, 390]) {
  for (const viewer of [11, 22]) {
    test(`${width}px, viewer ${viewer} sees consistent calendar and D-day rows`, async ({page, baseURL}) => {
      await page.setViewportSize({width, height: 844});
      await page.clock.setFixedTime(new Date(date + 'T03:00:00Z'));
      const responses: Record<string, unknown> = {
        '/api/auth/session': {user: {name: 'test'}, expires: '2030-01-01', vvue: {accessToken: 'test'}},
        '/back/api/landing/stage': {stage: 'complete'},
        '/back/api/users': {id: viewer},
        '/back/api/schedules/calendar': {
          ownerSlots: {[date]: [0, 1, 2]},
          scheduleMarkers: {[date]: ['SPECIAL', 'SHARED', 'FIRST', 'SECOND'], '2027-02-21': ['SHARED']},
        },
        '/back/api/schedules/calendar-daily': {
          schedules: schedules.map(scheduleResDto => ({
            scheduleResDto, ...(scheduleResDto.id === 3 ? {memoryId: 9, wroteMemory: true} : {}),
          })),
        },
        '/back/api/schedules/dday': {scheduleResDtoList: [
          ...schedules, {...schedules[2], id: 6, scheduleName: '산책', curDate: '2027-02-21'},
        ]},
      };
      await page.route('**/*', route => {
        const {origin, pathname} = new URL(route.request().url());
        if (origin !== baseURL) return route.abort();
        if (/^\/(back\/)?api\//.test(pathname)) return route.fulfill({json: responses[pathname] ?? {}});
        return route.continue();
      });

      for (const path of ['/calendar', '/d-day']) {
        await page.goto(path);
        const calendar = path === '/calendar';
        const buttons = schedules.map(({scheduleName}) => page.getByRole('button', {name: new RegExp(scheduleName)}));
        await expect(buttons[4]).toBeVisible({timeout: 20000});
        await page.evaluate(() => document.fonts.ready);
        const positions = [];
        for (const [i, button] of buttons.entries()) {
          await expect(button).toContainText(schedules[i].ownerNickname || '함께');
          const line = button.locator('[style*="border-color"]');
          await expect(line).toHaveCSS('border-left-width', '3px');
          await expect(line).toHaveCSS('border-left-color', [special, special, shared, sky, pink][i]);
          positions.push(await line.evaluate(el => el.getBoundingClientRect().left));
          expect(await button.evaluate(el => {
            const next = el.nextElementSibling;
            return el.scrollWidth <= el.clientWidth + 1 &&
              (!next || el.getBoundingClientRect().right <= next.getBoundingClientRect().left);
          })).toBe(true);
        }
        expect(new Set(positions).size).toBe(1);
        if (calendar) {
          await expect(buttons[0]).toContainText('종일');
          await expect(buttons[1].locator('[aria-label="반복"]')).toHaveCount(1);
          await expect(buttons[2]).toContainText('13:00');
          await expect(buttons[4]).toContainText('19:00');
          await expect(buttons[4]).not.toContainText('~');
          await expect(page.getByLabel('추억 보기')).toHaveAttribute('href', '/memory/9');
          await expect(page.getByLabel('내 추억 수정')).toHaveAttribute('href', '/memory/9/edit');
          const dots = page.locator('.react-calendar__tile--active .absoluteDiv span');
          await expect(dots).toHaveCount(4);
          expect(await dots.evaluateAll(nodes => nodes.map(el => getComputedStyle(el).backgroundColor)))
            .toEqual([special, shared, sky, pink]);
          const nextDay = page.locator('.react-calendar__tile').filter({hasText: /^21$/});
          await expect(nextDay.locator('.absoluteDiv span')).toHaveCSS('background-color', shared);
          expect(await dots.evaluateAll(nodes => nodes.every(el => el.getBoundingClientRect().width === 6))).toBe(true);
        } else {
          await expect(page.getByText('D-day', {exact: true})).toHaveCount(5);
          await expect(page.getByText('D-1', {exact: true})).toBeVisible();
        }
      }
    });
  }
}
