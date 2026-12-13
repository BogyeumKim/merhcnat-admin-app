// Play Integrity 토큰 요청(`features/auth/session/model/play-integrity.ts`) 자체 검사(`node:test`). 실행: `npm run check:integrity`.
// 네이티브 모듈 대신 가짜 `@expo/app-integrity`·`expo`를 넣어 준비 캐시·실패 재시도·제공자 만료 재준비를 확인한다.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

import './test-setup.mjs';

const fake = { prepareCalls: 0, prepareFails: 0, requestErrors: [] };
globalThis.__fakeIntegrity = fake;

const FAKES = {
  expo: `export class CodedError extends Error { constructor(code, message) { super(message); this.code = code; } }`,
  '@expo/app-integrity': `
    const fake = globalThis.__fakeIntegrity;
    export async function prepareIntegrityTokenProviderAsync() {
      fake.prepareCalls += 1;
      if (fake.prepareFails > 0) { fake.prepareFails -= 1; throw new Error('prepare failed'); }
    }
    export async function requestIntegrityCheckAsync(hash) {
      const error = fake.requestErrors.shift();
      if (error) throw error;
      return 'token:' + hash;
    }`,
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier in FAKES) return { url: `data:text/javascript,${encodeURIComponent(FAKES[specifier])}`, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

const { CodedError } = await import('expo');
const { preparePlayIntegrity, requestPlayIntegrityToken } = await import('../src/features/auth/session/model/play-integrity.ts');

test('준비 실패는 캐시하지 않고, 성공한 준비는 실행 동안 한 번만 한다', async () => {
  fake.prepareFails = 1;
  await assert.rejects(preparePlayIntegrity('123'));
  assert.equal(await requestPlayIntegrityToken('123', 'nonce-a'), 'token:nonce-a');
  assert.equal(await requestPlayIntegrityToken('123', 'nonce-b'), 'token:nonce-b');
  assert.equal(fake.prepareCalls, 2);
});

test('제공자 만료(ERR_APP_INTEGRITY_PROVIDER_INVALID)면 다시 준비해 한 번 더 요청한다', async () => {
  const before = fake.prepareCalls;
  fake.requestErrors.push(new CodedError('ERR_APP_INTEGRITY_PROVIDER_INVALID', 'expired'));
  assert.equal(await requestPlayIntegrityToken('123', 'nonce-c'), 'token:nonce-c');
  assert.equal(fake.prepareCalls, before + 1);
});

test('그 밖의 오류는 재시도하지 않고 던진다(호출자가 필드를 생략)', async () => {
  const before = fake.prepareCalls;
  fake.requestErrors.push(new CodedError('ERR_APP_INTEGRITY_API_NOT_AVAILABLE', 'no play services'));
  await assert.rejects(requestPlayIntegrityToken('123', 'nonce-d'), { code: 'ERR_APP_INTEGRITY_API_NOT_AVAILABLE' });
  assert.equal(fake.prepareCalls, before);
});
