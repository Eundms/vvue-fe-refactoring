const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('앱 창이 모두 닫혀 있으면 푸시의 회차 달력을 새로 연다', async () => {
  const handlers = {};
  let shown, opened;
  const origin = 'https://vvue.example';
  const self = {
    location: {origin},
    registration: {showNotification: async (_, options) => { shown = options; }},
    clients: {matchAll: async () => [], openWindow: async url => { opened = url; }},
    addEventListener: (name, handler) => { handlers[name] = handler; }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/push-notifications.js'), 'utf8'), {self, URL});
  let pending;
  const waitUntil = promise => { pending = promise; };
  handlers.push({data:{json:() => ({id:44, path:'/calendar?date=2032-03-31'})}, waitUntil});
  await pending;
  handlers.notificationclick({notification:{...shown, close() {}}, waitUntil});
  await pending;
  assert.equal(opened, origin + '/calendar?date=2032-03-31');
});

test('숨김 설정은 잠금 화면의 제목과 본문을 모두 가린다', async () => {
  const handlers = {};
  let notification;
  const self = {
    registration: {showNotification: (title, options) => { notification = {title, ...options}; }},
    addEventListener: (name, handler) => { handlers[name] = handler; }
  };
  const caches = {open: async () => ({match: async () => ({})})};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/push-notifications.js'), 'utf8'), {self, caches});
  let pending;
  handlers.push({data:{json:() => ({title:'개인 제목',body:'개인 본문',path:'/memory/8'})},waitUntil: promise => {pending=promise;}});
  await pending;
  assert.equal(notification.title, 'VVUE');
  assert.equal(notification.body, '새 알림이 도착했어요.');
  assert.equal(notification.data.target, '/memory/8');
});
