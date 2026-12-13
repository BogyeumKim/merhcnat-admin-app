// 기기 무결성 자체 검사(`node:test`). 실행: `npm run check:integrity`.
// - Android Play Integrity standard(`play-integrity.ts`): `requestHash` 테스트 벡터, 준비 캐시·실패 재시도, 제공자 만료 시 재준비.
// - iOS App Attest(`app-attest.ts`): "서버가 받아들인 키만 저장", "등록 공유", "키 버리기 뒤 재등록".
// 네이티브 모듈·저장소·API 대신 가짜를 넣는다(SHA-256은 Node WebCrypto).
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

import './test-setup.mjs';

process.env.EXPO_OS = 'ios';
const fake = { keys: 0, attestCalls: [], attested: true, store: new Map(), prepareCalls: 0, prepareFails: 0, requestErrors: [] };
globalThis.__fakeIntegrity = fake;

const FAKES = {
  '@expo/app-integrity': `
    const fake = globalThis.__fakeIntegrity;
    export const isSupported = true;
    export async function generateKeyAsync() { fake.keys += 1; return 'key-' + fake.keys; }
    export async function attestKeyAsync(keyId, challenge) { return 'attestation:' + keyId + ':' + challenge; }
    export async function generateAssertionAsync(keyId, challenge) { return 'assertion:' + keyId + ':' + challenge; }
    export async function prepareIntegrityTokenProviderAsync() {
      fake.prepareCalls += 1;
      if (fake.prepareFails > 0) { fake.prepareFails -= 1; throw new Error('prepare failed'); }
    }
    export async function requestIntegrityCheckAsync(hash) {
      const error = fake.requestErrors.shift();
      if (error) throw error;
      return 'token:' + hash;
    }`,
  expo: `export class CodedError extends Error { constructor(code, message) { super(message); this.code = code; } }`,
  'expo-crypto': `
    export const CryptoDigestAlgorithm = { SHA256: 'SHA-256' };
    export const digest = (algorithm, data) => crypto.subtle.digest(algorithm, data);`,
  '@/shared/lib/storage': `
    const store = globalThis.__fakeIntegrity.store;
    export const STORAGE_KEYS = { appAttestKeyId: 'integrity.appAttestKeyId' };
    export const storage = {
      getString: (key) => store.get(key) ?? null,
      setString: (key, value) => store.set(key, value),
      remove: (key) => store.delete(key),
    };`,
  '../api/integrity-api': `
    const fake = globalThis.__fakeIntegrity;
    let n = 0;
    export async function requestIntegrityNonce() { n += 1; return { nonce: 'attest-nonce-' + n, expiresInSeconds: 300 }; }
    export async function attestAppKey(body) { fake.attestCalls.push(body); return { attested: fake.attested }; }`,
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier in FAKES) return { url: `data:text/javascript,${encodeURIComponent(FAKES[specifier])}`, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

const { appAttestAssertion, appAttestSupported, forgetAppAttestKey } = await import('../src/features/auth/session/model/app-attest.ts');
const { CodedError } = await import('expo');
const { integrityRequestHash, preparePlayIntegrity, requestPlayIntegrityToken } = await import('../src/features/auth/session/model/play-integrity.ts');

test('requestHash = base64url(SHA-256(nonce UTF-8)), 패딩 없이 43자 (서버 계약 테스트 벡터)', async () => {
  assert.equal(await integrityRequestHash('abc'), 'ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
  const hash = await integrityRequestHash('Zx9_-' + 'a'.repeat(38));
  assert.match(hash, /^[A-Za-z0-9_-]{43}$/);
});

test('Play: 준비 실패는 캐시하지 않고, 성공한 준비는 실행 동안 한 번만 한다. 토큰 요청에는 nonce가 아닌 requestHash를 넣는다', async () => {
  fake.prepareFails = 1;
  await assert.rejects(preparePlayIntegrity('123'));
  assert.equal(await requestPlayIntegrityToken('123', 'abc'), 'token:ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
  assert.equal(await requestPlayIntegrityToken('123', 'nonce-b'), `token:${await integrityRequestHash('nonce-b')}`);
  assert.equal(fake.prepareCalls, 2);
});

test('Play: 제공자 만료(ERR_APP_INTEGRITY_PROVIDER_INVALID)면 다시 준비해 한 번 더 요청한다', async () => {
  const before = fake.prepareCalls;
  fake.requestErrors.push(new CodedError('ERR_APP_INTEGRITY_PROVIDER_INVALID', 'expired'));
  assert.equal(await requestPlayIntegrityToken('123', 'nonce-c'), `token:${await integrityRequestHash('nonce-c')}`);
  assert.equal(fake.prepareCalls, before + 1);
});

test('Play: 그 밖의 오류는 재시도하지 않고 던진다(호출자가 필드를 생략)', async () => {
  const before = fake.prepareCalls;
  fake.requestErrors.push(new CodedError('ERR_APP_INTEGRITY_API_NOT_AVAILABLE', 'no play services'));
  await assert.rejects(requestPlayIntegrityToken('123', 'nonce-d'), { code: 'ERR_APP_INTEGRITY_API_NOT_AVAILABLE' });
  assert.equal(fake.prepareCalls, before);
});

test('서버가 받아들이지 않은 키(attested: false)는 저장하지 않고 assertion도 보내지 않는다', async () => {
  fake.attested = false;
  assert.equal(appAttestSupported, true);
  assert.equal(await appAttestAssertion('device-1', 'login-nonce-a'), null);
  assert.equal(fake.store.size, 0);
  assert.equal(fake.attestCalls.length, 1);
});

test('등록은 별도 nonce로 증명하고, 받아들인 키로 로그인 nonce에 assertion을 만든다. 다음 로그인은 같은 키를 쓴다', async () => {
  fake.attested = true;
  fake.attestCalls.length = 0;
  const first = await appAttestAssertion('device-1', 'login-nonce-b');
  const body = fake.attestCalls[0];
  assert.deepEqual(first, { keyId: body.keyId, token: `assertion:${body.keyId}:login-nonce-b` });
  assert.equal(body.attestation, `attestation:${body.keyId}:${body.nonce}`);
  assert.notEqual(body.nonce, 'login-nonce-b');
  assert.deepEqual(await appAttestAssertion('device-1', 'login-nonce-c'), { keyId: body.keyId, token: `assertion:${body.keyId}:login-nonce-c` });
  assert.equal(fake.attestCalls.length, 1);
});

test('동시에 부르면 키 등록을 한 번만 한다', async () => {
  forgetAppAttestKey();
  fake.attestCalls.length = 0;
  const [a, b] = await Promise.all([appAttestAssertion('device-1', 'n1'), appAttestAssertion('device-1', 'n2')]);
  assert.equal(a.keyId, b.keyId);
  assert.equal(fake.attestCalls.length, 1);
});

test('DEVICE_ATTESTATION_REQUIRED 뒤(forgetAppAttestKey) 새 키를 증명한다', async () => {
  const before = fake.store.get('integrity.appAttestKeyId');
  forgetAppAttestKey();
  const after = await appAttestAssertion('device-1', 'login-nonce-d');
  assert.notEqual(after.keyId, before);
});
