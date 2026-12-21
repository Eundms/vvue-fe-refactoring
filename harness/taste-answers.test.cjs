const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Exercise the application modules with the same interceptor contract as src/apis/index.tsx.
function load(file, api = {}, sessionStorage) {
  const source = fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
  const {outputText} = ts.transpileModule(source, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true},
  });
  const scope = {exports: {}, require: name => {assert.equal(name, 'apis'); return api;}, sessionStorage};
  vm.runInNewContext(outputText, scope);
  return scope.exports;
}

const {answerInput, hasChanges, initialDraft, toggleChoice, moveChoice, findNotes} = load('app/taste-note/answers.ts');
const question = {
  prompt: '숙소를 고른다면?', noteTitle: '숙소를 고르는 기준',
  answer: {kind: 'RANK', minPicks: 2, maxPicks: 2, noteMax: 80, bodyMax: 0, allowCustom: false},
  choices: [
    {id: 'A', emoji: '🌲', text: '창밖 풍경'},
    {id: 'B', emoji: '🛏', text: '침대와 침구'},
    {id: 'C', emoji: '🤫', text: '조용한 방'},
  ],
};
const round = {id: 42, me: {id: 8}, question, myAnswer: null, partnerAnswer: null, revealed: false};

function storage() {
  const contents = new Map();
  return {
    getItem: key => contents.get(key),
    setItem: (key, value) => contents.set(key, value),
    removeItem: key => contents.delete(key),
  };
}

test('KAN-145 우선순위는 누른 순서와 순위 변경을 보존하고 복수 선택은 보기 순서를 쓴다', () => {
  const draft = initialDraft(round);
  const first = toggleChoice(question, [], 'C');
  assert.equal(answerInput(question, {...draft, choiceIds: first}), null);
  const ordered = toggleChoice(question, first, 'A');
  assert.equal(ordered.join(), 'C,A');
  assert.equal(toggleChoice(question, ordered, 'B').join(), 'C,A');
  assert.equal(toggleChoice(question, ordered, 'C').join(), 'A');
  assert.equal(moveChoice(ordered, 1, -1).join(), 'A,C');
  assert.equal(ordered.join(), 'C,A');
  const multi = {...question, answer: {...question.answer, kind: 'MULTI', minPicks: 1}};
  assert.equal(toggleChoice(multi, first, 'A').join(), 'A,C');
});

test('KAN-145 직접 쓴 답과 보기를 분리하고 이모지·줄바꿈을 보존한다', () => {
  const single = {...question, answer: {...question.answer, kind: 'SINGLE', minPicks: 1, maxPicks: 1, bodyMax: 40, allowCustom: true}};
  const draft = {...initialDraft(round), body: '🌳'.repeat(40), note: '  ', direct: true};
  assert.equal(answerInput(single, draft).body, draft.body);
  assert.equal(answerInput(single, draft).note, '');
  assert.equal(answerInput(single, {...draft, body: draft.body + '🌳'}), null);
  assert.equal(answerInput(single, {...draft, body: '\n　 '}), null);
  assert.equal(answerInput(single, {...draft, direct: false, choiceIds: ['B']}).body, '');
  const text = {...question, answer: {kind: 'TEXT', minPicks: 0, maxPicks: 0, bodyMax: 160, noteMax: 0}};
  const body = '그날 함께\n걷던 길 🌲';
  assert.equal(answerInput(text, {...draft, body}).body, body);
  assert.equal(answerInput(text, {...draft, body, note: '한마디'}), null);
});

test('KAN-145 다른 사람, 다른 회차, 낡은 보기 또는 공개된 답으로 초안을 복원하지 않는다', async () => {
  const revealed = {...round, revealed: true};
  const api = load('apis/tasteApi.ts', {get: async () => ({status: 200, data: revealed})}, storage());
  const original = initialDraft(round);
  assert.equal(hasChanges(original, original), false);
  const draft = {...original, choiceIds: ['C'], note: '기록 중'};
  assert.equal(hasChanges(draft, original), true);
  api.saveDraft(round, draft);
  assert.equal(api.draftLabel(8, 42), '이어서 답하기');
  assert.equal(api.draftLabel(9, 42), '');
  assert.equal(api.draftLabel(8, 99), '');
  assert.equal(api.getDraft(round).note, draft.note);
  assert.equal(api.getDraft(revealed), null);
  api.saveDraft(round, {...draft, choiceIds: ['foreign']});
  assert.equal(api.getDraft(round), null);
  const waiting = {...round, myAnswer: {choiceIds: ['A', 'B'], note: '', body: '', deleted: false}};
  api.saveDraft(waiting, {...draft, editing: true});
  assert.equal(api.draftLabel(8, 42), '이어서 수정하기');
  assert.equal(api.getDraft(round), null);
  assert.equal(api.getDraft(waiting).note, draft.note);
  await api.getCurrentRound();
  assert.equal(api.draftLabel(8, 42), '');
});

test('KAN-145 저장소 차단과 API의 미발행·접근 종료·공개 충돌 응답을 구분한다', async () => {
  const api = load('apis/tasteApi.ts', {
    get: async () => ({status: 204}),
    request: async ({method}) => ({status: method === 'PUT' ? 409 : 404, data: {message: 'error'}}),
  });
  api.saveDraft(round, initialDraft(round));
  assert.equal(api.getDraft(round), null);
  assert.equal(await api.getCurrentRound(), null);
  await assert.rejects(api.getRound(42), {status: 404});
  await assert.rejects(api.saveAnswer(42, {choiceIds: ['A', 'B'], body: '', note: ''}), {status: 409});
});

test('KAN-146 노트는 공개된 소유자의 본문·선택·한마디만 검색하고 삭제 시 상대 답은 유지한다', () => {
  const shared = {...round, revealed: true,
    myAnswer: {choiceIds: ['B', 'C'], body: '', note: '오늘은 일찍 자자', deleted: false},
    partnerAnswer: {choiceIds: ['A', 'B'], body: '', note: '붕어빵!', deleted: false},
  };
  const rounds = [shared, {...shared, id: 41, revealed: false}];
  assert.equal(findNotes(rounds, 'me', '').length, 1);
  assert.equal(findNotes(rounds, 'me', '고르는 기준').length, 1);
  assert.equal(findNotes(rounds, 'me', '고른다면').length, 1);
  assert.equal(findNotes(rounds, 'me', '창밖').length, 0);
  assert.equal(findNotes(rounds, 'me', '붕어빵').length, 0);
  assert.equal(findNotes(rounds, 'partner', '창밖풍경').length, 1);
  assert.equal(findNotes(rounds, 'partner', '붕 어 빵').length, 1);
  shared.myAnswer.deleted = true;
  assert.equal(findNotes(rounds, 'me', '오늘은').length, 0);
  assert.equal(findNotes(rounds, 'partner', '붕어빵').length, 1);
});
