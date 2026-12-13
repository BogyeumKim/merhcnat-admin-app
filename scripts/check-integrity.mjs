// iOS App Attest 키 등록·assertion(`features/auth/session/model/app-attest.ts`) 자체 검사(`node:test`). 실행: `npm run check:integrity`.
// 네이티브 모듈·저장소·API 대신 가짜를 넣어 "서버가 받아들인 키만 저장", "등록 공유", "키 버리기 뒤 재등록"을 확인한다.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

import './test-setup.mjs';

process.env.EXPO_OS = 'ios';
const fake = { keys: 0, attestCalls: [], attested: true, store: new Map() };
globalThis.__fakeIntegrity = fake;

const FAKES = {
  '@expo/app-integrity': `
    const fake = globalThis.__fakeIntegrity;
    export const isSupported = true;
    export async function generateKeyAsync() { fake.keys += 1; return 'key-' + fake.keys; }
    export async function attestKeyAsync(keyId, challenge) { return 'attestation:' + keyId + ':' + challenge; }
    export async function generateAssertionAsync(keyId, challenge) { return 'assertion:' + keyId + ':' + challenge; }`,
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
