const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function sessionCallbacks(fetch) {
  const source = fs.readFileSync(path.join(__dirname, '../src/lib/auth.ts'), 'utf8');
  const {outputText} = ts.transpileModule(source, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop:true},
  });
  const scope = {exports:{}, require, fetch, URLSearchParams, Buffer, process:{env:{}}};
  vm.runInNewContext(outputText, scope);
  return scope.exports.default;
}

test('세션 응답에 갱신 자격을 포함하지 않고 로그아웃을 공급자에 전달한다', async () => {
  const calls = [];
  const encoded = Buffer.from(JSON.stringify({exp:2000000000})).toString('base64url');
  const apiToken = 'fixture.' + encoded + '.fixture';
  const options = sessionCallbacks(async (url, request) => {
    calls.push({url,request});
    return {ok:true,json:async()=>({userId:7,stage:'complete',accessToken:apiToken,refreshToken:'old-fixture'})};
  });
  const jwt = await options.callbacks.jwt({token:{},account:{access_token:'identity-fixture',refresh_token:'private-fixture'}});
  const exposed = await options.callbacks.session({session:{},token:jwt});
  assert.deepEqual(Object.keys(exposed.vvue).sort(), ['accessToken','stage','userId']);
  assert.doesNotMatch(JSON.stringify(exposed), /private-fixture|old-fixture/);
  await options.events.signOut({token:jwt});
  assert.equal(calls.length, 2);
  assert.ok(calls[1].url.endsWith('/logout'));
  assert.equal(calls[1].request.body.get('refresh_token'), 'private-fixture');
});

test('인증 서버에서 갱신할 수 없는 세션을 종료한다', async () => {
  const options = sessionCallbacks(async () => ({ok:false,status:400,json:async()=>({error:'invalid_grant'})}));
  const result = await options.callbacks.jwt({token:{vvue:{userId:7},validUntil:0,providerRefresh:'expired-fixture'}});
  assert.deepEqual(Object.keys(result), []);
});
