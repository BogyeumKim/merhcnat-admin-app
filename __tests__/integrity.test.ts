// 기기 무결성.
// - Android Play Integrity standard(`play-integrity.ts`): `requestHash` 테스트 벡터, 준비 캐시·실패 재시도, 제공자 만료 시 재준비.
// - iOS App Attest(`app-attest.ts`): "서버가 받아들인 키만 저장", "등록 공유", "키 버리기 뒤 재등록", "이 기기에 없는 키면 한 번만 재등록".
// 네이티브 모듈·저장소·API 대신 가짜를 넣는다(SHA-256은 Node WebCrypto).
import { CodedError } from 'expo';

import { appAttestAssertion, appAttestSupported, forgetAppAttestKey } from '@/features/auth/session/model/app-attest';
import { integrityRequestHash, preparePlayIntegrity, requestPlayIntegrityToken } from '@/features/auth/session/model/play-integrity';

const mockFake = {
  keys: 0,
  attestCalls: [] as { keyId: string; attestation: string; nonce: string }[],
  attested: true,
  store: new Map<string, string>(),
  prepareCalls: 0,
  prepareFails: 0,
  requestErrors: [] as Error[],
  assertCalls: 0,
  assertErrors: [] as Error[],
};

jest.mock('@expo/app-integrity', () => ({
  isSupported: true,
  generateKeyAsync: async () => `key-${(mockFake.keys += 1)}`,
  attestKeyAsync: async (keyId: string, challenge: string) => `attestation:${keyId}:${challenge}`,
  generateAssertionAsync: async (keyId: string, challenge: string) => {
    mockFake.assertCalls += 1;
    const error = mockFake.assertErrors.shift();
    if (error) throw error;
    return `assertion:${keyId}:${challenge}`;
  },
  prepareIntegrityTokenProviderAsync: async () => {
    mockFake.prepareCalls += 1;
    if (mockFake.prepareFails > 0) {
      mockFake.prepareFails -= 1;
      throw new Error('prepare failed');
    }
  },
  requestIntegrityCheckAsync: async (hash: string) => {
    const error = mockFake.requestErrors.shift();
    if (error) throw error;
    return `token:${hash}`;
  },
}));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digest: (algorithm: string, data: BufferSource) => crypto.subtle.digest(algorithm, data),
}));
jest.mock('@/shared/lib/storage', () => ({
  STORAGE_KEYS: { appAttestKeyId: 'integrity.appAttestKeyId' },
  storage: {
    getString: (key: string) => mockFake.store.get(key) ?? null,
    setString: (key: string, value: string) => mockFake.store.set(key, value),
    remove: (key: string) => mockFake.store.delete(key),
  },
}));
let mockNonce = 0;
jest.mock('@/features/auth/session/api/integrity-api', () => ({
  requestIntegrityNonce: async () => ({ nonce: `attest-nonce-${(mockNonce += 1)}`, expiresInSeconds: 300 }),
  attestAppKey: async (body: (typeof mockFake.attestCalls)[number]) => {
    mockFake.attestCalls.push(body);
    return { attested: mockFake.attested };
  },
}));

test('requestHash = base64url(SHA-256(nonce UTF-8)), 패딩 없이 43자 (서버 계약 테스트 벡터)', async () => {
  expect(await integrityRequestHash('abc')).toBe('ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
  const hash = await integrityRequestHash('Zx9_-' + 'a'.repeat(38));
  expect(hash).toMatch(/^[A-Za-z0-9_-]{43}$/);
});

test('Play: 준비 실패는 캐시하지 않고, 성공한 준비는 실행 동안 한 번만 한다. 토큰 요청에는 nonce가 아닌 requestHash를 넣는다', async () => {
  mockFake.prepareFails = 1;
  await expect(preparePlayIntegrity('123')).rejects.toThrow();
  expect(await requestPlayIntegrityToken('123', 'abc')).toBe('token:ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
  expect(await requestPlayIntegrityToken('123', 'nonce-b')).toBe(`token:${await integrityRequestHash('nonce-b')}`);
  expect(mockFake.prepareCalls).toBe(2);
});

test('Play: 제공자 만료(ERR_APP_INTEGRITY_PROVIDER_INVALID)면 다시 준비해 한 번 더 요청한다', async () => {
  const before = mockFake.prepareCalls;
  mockFake.requestErrors.push(new CodedError('ERR_APP_INTEGRITY_PROVIDER_INVALID', 'expired'));
  expect(await requestPlayIntegrityToken('123', 'nonce-c')).toBe(`token:${await integrityRequestHash('nonce-c')}`);
  expect(mockFake.prepareCalls).toBe(before + 1);
});

test('Play: 그 밖의 오류는 재시도하지 않고 던진다(호출자가 필드를 생략)', async () => {
  const before = mockFake.prepareCalls;
  mockFake.requestErrors.push(new CodedError('ERR_APP_INTEGRITY_API_NOT_AVAILABLE', 'no play services'));
  await expect(requestPlayIntegrityToken('123', 'nonce-d')).rejects.toMatchObject({ code: 'ERR_APP_INTEGRITY_API_NOT_AVAILABLE' });
  expect(mockFake.prepareCalls).toBe(before);
});

test('서버가 받아들이지 않은 키(attested: false)는 저장하지 않고 assertion도 보내지 않는다', async () => {
  mockFake.attested = false;
  expect(appAttestSupported).toBe(true);
  expect(await appAttestAssertion('device-1', 'login-nonce-a')).toBeNull();
  expect(mockFake.store.size).toBe(0);
  expect(mockFake.attestCalls).toHaveLength(1);
});

test('등록은 별도 nonce로 증명하고, 받아들인 키로 로그인 nonce에 assertion을 만든다. 다음 로그인은 같은 키를 쓴다', async () => {
  mockFake.attested = true;
  mockFake.attestCalls.length = 0;
  const first = await appAttestAssertion('device-1', 'login-nonce-b');
  const body = mockFake.attestCalls[0];
  expect(first).toEqual({ keyId: body.keyId, token: `assertion:${body.keyId}:login-nonce-b` });
  expect(body.attestation).toBe(`attestation:${body.keyId}:${body.nonce}`);
  expect(body.nonce).not.toBe('login-nonce-b');
  expect(await appAttestAssertion('device-1', 'login-nonce-c')).toEqual({ keyId: body.keyId, token: `assertion:${body.keyId}:login-nonce-c` });
  expect(mockFake.attestCalls).toHaveLength(1);
});

test('동시에 부르면 키 등록을 한 번만 한다', async () => {
  forgetAppAttestKey();
  mockFake.attestCalls.length = 0;
  const [a, b] = await Promise.all([appAttestAssertion('device-1', 'n1'), appAttestAssertion('device-1', 'n2')]);
  expect(a?.keyId).toBe(b?.keyId);
  expect(a?.keyId).toBeTruthy();
  expect(mockFake.attestCalls).toHaveLength(1);
});

test('DEVICE_ATTESTATION_REQUIRED 뒤(forgetAppAttestKey) 새 키를 증명한다', async () => {
  const before = mockFake.store.get('integrity.appAttestKeyId');
  forgetAppAttestKey();
  const after = await appAttestAssertion('device-1', 'login-nonce-d');
  expect(before).toBeTruthy();
  expect(after?.keyId).toBeTruthy();
  expect(after?.keyId).not.toBe(before);
});

const invalidKey = () => new CodedError('ERR_APP_INTEGRITY_INVALID_KEY', 'invalid key');

test('저장한 키가 이 기기에 없으면(INVALID_KEY) 버리고 새 키를 등록해 같은 nonce로 다시 만든다', async () => {
  const before = mockFake.store.get('integrity.appAttestKeyId');
  mockFake.attestCalls.length = 0;
  mockFake.assertErrors.push(invalidKey());
  const result = await appAttestAssertion('device-1', 'login-nonce-e');
  expect(mockFake.attestCalls).toHaveLength(1);
  const { keyId } = mockFake.attestCalls[0];
  expect(keyId).not.toBe(before);
  expect(result).toEqual({ keyId, token: `assertion:${keyId}:login-nonce-e` });
  expect(mockFake.store.get('integrity.appAttestKeyId')).toBe(keyId);
});

test('재등록한 키도 INVALID_KEY면 더 시도하지 않고 던진다', async () => {
  mockFake.attestCalls.length = 0;
  mockFake.assertCalls = 0;
  mockFake.assertErrors.push(invalidKey(), invalidKey());
  await expect(appAttestAssertion('device-1', 'login-nonce-f')).rejects.toMatchObject({ code: 'ERR_APP_INTEGRITY_INVALID_KEY' });
  expect(mockFake.attestCalls).toHaveLength(1);
  expect(mockFake.assertCalls).toBe(2);
});

test('그 밖의 assertion 오류는 키를 유지하고 그대로 던진다', async () => {
  const before = mockFake.store.get('integrity.appAttestKeyId');
  mockFake.attestCalls.length = 0;
  mockFake.assertErrors.push(new CodedError('ERR_APP_INTEGRITY_SERVER_UNAVAILABLE', 'unavailable'));
  await expect(appAttestAssertion('device-1', 'login-nonce-g')).rejects.toMatchObject({ code: 'ERR_APP_INTEGRITY_SERVER_UNAVAILABLE' });
  expect(mockFake.attestCalls).toHaveLength(0);
  expect(mockFake.store.get('integrity.appAttestKeyId')).toBe(before);
});
