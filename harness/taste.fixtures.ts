import {expect, test as base} from '@playwright/test';
import type {TasteRound} from '../src/apis/tasteApi';

// Fixed v2 question examples kept in this repo so the harness can run independently.
export const questions = {
  Q001: {
    id: 'Q001', topic: 'TASTE', noteTitle: '약속 없는 주말엔', prompt: '약속 없는 주말엔 뭐 하면서 쉬고 싶어?',
    answer: {kind: 'SINGLE', minPicks: 1, maxPicks: 1, allowCustom: true, bodyMax: 40, noteMax: 80},
    choices: [
      {id: 'Q001-A', text: '집에서 뒹굴기', emoji: '🏠'},
      {id: 'Q001-B', text: '카페 가기', emoji: '☕'},
      {id: 'Q001-C', text: '공원 산책', emoji: '🌳'},
      {id: 'Q001-D', text: '즉흥 드라이브', emoji: '🚗'},
    ],
  },
  Q088: {
    id: 'Q088', topic: 'TASTE', noteTitle: '숙소를 고르는 기준', prompt: '숙소를 고를 때 뭐가 제일 중요해?',
    answer: {kind: 'RANK', minPicks: 3, maxPicks: 3, allowCustom: false, bodyMax: 0, noteMax: 80},
    choices: [
      {id: 'Q088-A', text: '침대와 침구', emoji: '🛌'},
      {id: 'Q088-B', text: '창밖 풍경', emoji: '🪟'},
      {id: 'Q088-C', text: '이동하기 좋은 위치', emoji: '🚉'},
      {id: 'Q088-D', text: '조용한 방', emoji: '🤫'},
    ],
  },
  Q105: {
    id: 'Q105', topic: 'TASTE', noteTitle: '여행 계획의 여유', prompt: '여행 가기 전에 어디까지 정해 두면 마음이 편해?',
    answer: {kind: 'SCALE', minPicks: 1, maxPicks: 1, allowCustom: false, bodyMax: 0, noteMax: 80},
    choices: [
      {id: 'Q105-A', emoji: '🎒', text: '일단 출발', value: 1},
      {id: 'Q105-B', emoji: '🏨', text: '숙소만 예약', value: 2},
      {id: 'Q105-C', emoji: '📍', text: '하루에 딱 한 곳', value: 3},
      {id: 'Q105-D', emoji: '🗺️', text: '오전과 오후 한 곳씩', value: 4},
      {id: 'Q105-E', emoji: '🗓️', text: '시간별로 꼼꼼하게', value: 5},
    ],
  },
  Q114: {
    id: 'Q114', topic: 'MEMORY', noteTitle: '옮아 버린 말버릇', prompt: '나한테 옮은 말버릇 하나만 그대로 써 봐.',
    answer: {kind: 'TEXT', minPicks: 0, maxPicks: 0, allowCustom: false, bodyMax: 160, noteMax: 0},
    choices: [],
  },
  Q140: {
    id: 'Q140', topic: 'LIFE', noteTitle: '약속을 준비하는 손길', prompt: '다음 약속 때 내가 맡아 주면 편한 일은?',
    answer: {kind: 'MULTI', minPicks: 1, maxPicks: 2, allowCustom: false, bodyMax: 0, noteMax: 80},
    choices: [
      {id: 'Q140-A', emoji: '📅', text: '날짜 맞추기'},
      {id: 'Q140-B', emoji: '📍', text: '장소 찾기'},
      {id: 'Q140-C', emoji: '🎫', text: '예약하기'},
      {id: 'Q140-D', emoji: '🗺️', text: '길 찾기'},
      {id: 'Q140-E', emoji: '🎒', text: '준비물 챙기기'},
      {id: 'Q140-F', emoji: '🚗', text: '이동편 알아보기'},
    ],
  },
} satisfies Record<string, TasteRound['question']>;

export const myNote = '작은 소리에도 잘 깨니까.';
export const theirNote = '아침에 일출도 보자.';
export const currentPath = '/taste-note/question/42';
export const answer = (choiceIds: string[], note = '', body = '') => ({choiceIds, note, body, deleted: false});

function fixtures() {
  const me = {id: 1, nickname: '바다'};
  const partner = {id: 2, nickname: '구름'};
  const current: TasteRound = {
    id: 42, marriedId: 7, issuedAt: '2026-12-22T19:30:00',
    me, partner, question: questions.Q088, myAnswer: null, partnerAnswer: null, revealed: false,
  };
  const archive: TasteRound[] = [
    {...current, id: 41, question: questions.Q001, issuedAt: '2026-12-18T19:30:00', revealed: true,
      myAnswer: answer(['Q001-D'], '음악은 네가 골라 줘!'), partnerAnswer: answer(['Q001-C'], '붕어빵도 사 먹자.')},
    {...current, id: 40, question: questions.Q114, issuedAt: '2026-12-15T19:30:00', revealed: true,
      myAnswer: answer([], '', '맛있겠다!'), partnerAnswer: answer([], '', '붕어빵 한 입만!')},
  ];
  return {
    current, archive,
    user: {...me, email: 'sea@example.test', birthday: '1995-05-10', statusMessage: '바다가 좋아', picture: null},
    spouse: {...partner, birthday: '1997-12-01', statusMessage: '구름이 좋아', picture: null},
    profileWrites: [] as unknown[],
    answerWrites: [] as unknown[],
    settings: {activityMask: 7, reminderDays: [], quietStart: null, quietEnd: null,
      letterPushEnabled: true, tastePushEnabled: true},
    read: false, letter: false, paired: true, failNextSave: false,
    reveal() {
      current.revealed = true;
      current.partnerAnswer = answer(['Q088-B', 'Q088-A', 'Q088-C'], theirNote);
    },
  };
}

export const test = base.extend<{api: ReturnType<typeof fixtures>}>({
  api: async ({context, page, baseURL}, use) => {
    const api = fixtures();
    const {user, spouse, current} = api;
    const unexpected: string[] = [];
    await page.clock.setFixedTime(new Date('2026-12-25T12:00:00+09:00'));
    await context.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin !== baseURL) return route.abort();
      const json = (data: unknown) => route.fulfill({json: data});
      if (url.pathname === '/api/auth/session') {
        return json({user: {name: user.nickname}, vvue: {userId: user.id}, expires: '2099-01-01'});
      }
      if (!url.pathname.startsWith('/back/api/')) {
        if (url.pathname.startsWith('/api/')) return route.abort();
        return route.continue();
      }
      const path = url.pathname.slice('/back/api'.length);
      const request = req.method() + ' ' + path;
      const rounds = [current, ...api.archive];
      switch (request) {
        case 'GET /landing/stage': return json({stage: api.paired ? 'complete' : 'authed'});
        case 'GET /cycle': return json({viewer:user.id, today:'2026-12-25', partner:null});
        case 'GET /bucket': return json({coupleId: current.marriedId, today:'2026-12-25', items:[]});
        case 'GET /users': return json(user);
        case 'PUT /users': {
          const patch = req.postDataJSON();
          api.profileWrites.push(patch);
          return json(Object.assign(user, patch));
        }
        case 'GET /married/info': return json({id: current.marriedId, marriedDay: '2025-01-01',
          first: current.me, second: current.partner, picture: null});
        case 'GET /married/partner-profile': return json(spouse);
        case 'GET /memory': return json({allMemories: [], hasNext: false});
        case 'GET /me/letters': return json({items: [], nextCursor: null});
        case 'GET /event-banners': return json(api.letter ? [{
          occurrenceId: 17, title: '크리스마스 편지', campaignCode: 'christmas-letter',
          opensAt: '2026-12-25T00:00:00+09:00', nextChangeAt: Date.parse('2026-12-26T00:00:00+09:00'),
          receivedId: 8, sentId: null, canSend: false,
        }] : []);
        case 'GET /notify/settings': return json(api.settings);
        case 'PUT /notify/settings/taste':
          api.settings.tastePushEnabled = req.postDataJSON();
          return route.fulfill({status: 204});
        case 'GET /notify': return json({
          vvueNotificationResDtoList: [
            ...(current.revealed ? [{id: 10, notificationType: 'TASTE_REVEALED', receiverId: user.id,
              data: {targetPath: currentPath}, createdAt: current.issuedAt, isRead: false,
              content: {title: '둘의 답', body: '구름도 답했어요. 같이 볼까요?', image: ''}}] : []),
            {id: 9, notificationType: 'TASTE', receiverId: user.id,
            data: {targetPath: currentPath}, createdAt: current.issuedAt, isRead: api.read,
            content: {title: '', body: current.question.prompt, image: ''}}],
          hasNext: false, lastCursorId: 9,
        });
        case 'GET /notify/read/10':
        case 'GET /notify/read/9':
          api.read = true;
          return route.fulfill({status: 204});
        case 'GET /taste/rounds/current': return api.paired ? json(current) : route.fulfill({status: 204});
        case 'GET /taste/notes': {
          const owner = url.searchParams.get('owner');
          if (owner !== 'me' && owner !== 'partner') break;
          const key = owner === 'me' ? 'myAnswer' : 'partnerAnswer';
          return json(rounds.filter(r => r.revealed && r[key]?.deleted === false));
        }
        case 'PUT /taste/rounds/42/answers/me': {
          const payload = req.postDataJSON();
          api.answerWrites.push(payload);
          if (api.failNextSave) {
            api.failNextSave = false;
            return route.fulfill({status: 503, json: {}});
          }
          current.myAnswer = {...payload, deleted: false};
          return json(current);
        }
        case 'DELETE /taste/rounds/42/answers/me':
          current.myAnswer = {...answer([]), deleted: true};
          return json(current);
      }
      const round = rounds.find(r => request === 'GET /taste/rounds/' + r.id);
      if (round) return json(round);
      unexpected.push(request);
      return route.fulfill({status: 404, json: {}});
    });
    await use(api);
    expect(unexpected, 'Unhandled API requests').toEqual([]);
  },
});
