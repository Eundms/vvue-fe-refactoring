const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const {createElement: h} = require('react');
const {renderToStaticMarkup} = require('react-dom/server');

const fileName = path.join(__dirname, '../src/app/memory/[id]/edit/page.tsx');
const {outputText} = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), {
  fileName,
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
});

function render(id) {
  const keys = [];
  const requests = [];
  const user = {id: 1};
  const imports = {
    'react/jsx-runtime': require('react/jsx-runtime'),
    'next/navigation': {useParams: () => ({id})},
    'next/link': 'a',
    '@components/atoms/loading/Loading': () => null,
    '@components/memory/MemoryEditor': () => h('form'),
    'apis/userApi': {getUserInfoApi: () => ({data: user})},
    'apis/memoryApi': {getEachMemoryApi: memoryId => {
      requests.push(memoryId);
      return {userMemories: [{user}], placeMemories: [], scheduleInfo: {}};
    }},
    swr: (key, fetcher) => {
      keys.push(key);
      return key == null ? {} : {data: fetcher(key)};
    },
  };
  const scope = {exports: {}, require: name => imports[name]};
  vm.runInNewContext(outputText, scope);
  const html = renderToStaticMarkup(h(scope.exports.default));
  return {keys, requests, html};
}

test('KAN-225 추억 ID의 문자열 키를 유지하고 숫자 ID로 한 번 조회한다', () => {
  const {keys, requests, html} = render('42');
  assert.deepEqual(keys, ['myInfo', '42']);
  assert.deepEqual(requests, [42]);
  assert.match(html, /<form/);
});

test('KAN-225 유효한 단일 추억 ID가 없으면 조회와 편집을 막는다', () => {
  for (const id of [undefined, ['42'], '', '0', '-1', '1.5', '4e2', 'abc', '9007199254740992']) {
    const {keys, requests, html} = render(id);
    assert.deepEqual(keys, ['myInfo', null], JSON.stringify(id));
    assert.deepEqual(requests, []);
    assert.match(html, /role="alert">추억을 불러오지 못했어요/);
    assert.doesNotMatch(html, /<form/);
  }
});
