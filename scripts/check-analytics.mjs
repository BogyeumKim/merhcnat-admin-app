// 사용 분석 자체 검사(`node:test`). 실행: `npm run check:analytics`.
// 화면 이름에 동적 값·그룹이 들어가지 않는지, 서버 `analyticsId`가 형식이 틀리면 버려지고 로그인 응답은 통과하는지,
// 계정 구분값(`account-key`)이 해시 계산 중에는 `pending`이고 그사이 로그아웃하면 늦은 결과를 버리는지 확인한다.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

import './test-setup.mjs';

// 아이디 해시(`accountHashOf`, 네이티브 expo-crypto)를 테스트가 끝내는 시점을 정할 수 있는 promise로 바꾼다.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('/biometric-markers')) {
      return { url: 'data:text/javascript,export const accountHashOf = (id) => globalThis.accountHashOf(id);', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { clearAccountKey, getAccountKey, isAccountKeyPending, setAccountKey } = await import('../src/features/auth/session/model/account-key.ts');

const { toScreenName } = await import('../src/shared/observability/screen-name.ts');
const { serverLoginSuccessSchema, serverPasswordChangedSchema } = await import('../src/features/auth/shared/model/schemas.ts');

test('라우트 세그먼트에서 그룹·동적 세그먼트·index를 뺀다', () => {
  assert.equal(toScreenName([]), 'home');
  assert.equal(toScreenName(['(tabs)']), 'home');
  assert.equal(toScreenName(['(tabs)', 'index']), 'home');
  assert.equal(toScreenName(['(tabs)', 'transactions']), 'transactions');
  assert.equal(toScreenName(['feature', '[id]']), 'feature');
  assert.equal(toScreenName(['settings', 'index']), 'settings');
  assert.equal(toScreenName(['settings', 'biometric']), 'settings/biometric');
  assert.equal(toScreenName(['sign-in']), 'sign-in');
});

const success = { step: 'SUCCESS', userType: 1, accessToken: 'dummy-token' };
const uuid = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';

test('analyticsId: UUID만 받고, 없거나 틀려도 로그인 응답은 통과한다', () => {
  assert.equal(serverLoginSuccessSchema.parse({ ...success, analyticsId: uuid }).analyticsId, uuid);
  for (const bad of [undefined, null, '', 'merchant-0001', 123]) {
    const parsed = serverLoginSuccessSchema.safeParse({ ...success, analyticsId: bad });
    assert.equal(parsed.success, true, String(bad));
    assert.equal(parsed.data.analyticsId, undefined, String(bad));
  }
  assert.equal(serverPasswordChangedSchema.parse({ accessToken: 'dummy-token', analyticsId: uuid }).analyticsId, uuid);
  assert.equal(serverPasswordChangedSchema.parse({ accessToken: 'dummy-token', analyticsId: 'x' }).analyticsId, undefined);
});

/** 해시 요청을 붙잡아 두고 테스트가 `resolve`로 끝낸다. */
function holdHash() {
  const held = {};
  globalThis.accountHashOf = (id) => new Promise((resolve) => Object.assign(held, { id, resolve }));
  return held;
}

test('account-key: analyticsId가 있으면 바로 정해진다', () => {
  holdHash();
  setAccountKey(uuid, 'merchant-0001');
  assert.equal(isAccountKeyPending(), false);
  assert.equal(getAccountKey(), uuid);
  clearAccountKey();
});

test('account-key: 해시가 끝날 때까지 pending(공지 팝업이 기다림), 끝나면 해시', async () => {
  const held = holdHash();
  setAccountKey(undefined, 'merchant-0001');
  assert.equal(isAccountKeyPending(), true);
  assert.equal(getAccountKey(), null);
  held.resolve('hash-a');
  await Promise.resolve();
  assert.equal(isAccountKeyPending(), false);
  assert.equal(getAccountKey(), 'hash-a');
  clearAccountKey();
});

test('account-key: 해시 계산 중 로그아웃하면 늦게 온 결과를 버린다', async () => {
  const held = holdHash();
  setAccountKey(undefined, 'merchant-0001');
  clearAccountKey();
  held.resolve('hash-late');
  await Promise.resolve();
  assert.equal(isAccountKeyPending(), false);
  assert.equal(getAccountKey(), null);
});

test('account-key: 다른 로그인이 오면 이전 해시를 버린다', async () => {
  const first = holdHash();
  setAccountKey(undefined, 'merchant-0001');
  setAccountKey(uuid, 'merchant-0002');
  first.resolve('hash-old');
  await Promise.resolve();
  assert.equal(getAccountKey(), uuid);
  clearAccountKey();
});

test('account-key: analyticsId도 아이디도 없으면 null(기록하지 않음)로 정해진다', async () => {
  const held = holdHash();
  setAccountKey(undefined, null);
  held.resolve(null);
  await Promise.resolve();
  assert.equal(isAccountKeyPending(), false);
  assert.equal(getAccountKey(), null);
});
