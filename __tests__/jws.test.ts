// 생체 로그인 JWS 조립(`features/auth/biometric/model/jws.ts`).
// 1) base64/base64url 인코딩이 Node Buffer와 같은지 2) Node가 만든 P-256 DER 서명을 r‖s로 바꾼 JWS가 표준 검증(ieee-p1363)을 통과하는지
// (r·s 앞자리가 0인 경우가 나오도록 여러 번 반복) 3) 잘못된 DER을 거부하는지 4) 용도·aud·azp가 기대값일 때만 서명하는지 확인한다.
import { createPublicKey, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';

import {
  assembleJws,
  base64Decode,
  base64UrlEncode,
  CHALLENGE_AUDIENCE,
  CHALLENGE_AUTHORIZED_PARTY,
  derToJoseSignature,
  isSignableChallenge,
  jwsSigningInput,
  toBase64Url,
} from '@/features/auth/biometric/model/jws';

test('base64/base64url이 Node Buffer와 같다', () => {
  for (let length = 0; length < 70; length += 1) {
    const bytes = randomBytes(length);
    expect(base64UrlEncode(bytes)).toBe(bytes.toString('base64url'));
    expect(Buffer.from(base64Decode(bytes.toString('base64')))).toEqual(bytes);
    expect(Buffer.from(base64Decode(bytes.toString('base64url')))).toEqual(bytes);
    expect(toBase64Url(bytes.toString('base64'))).toBe(bytes.toString('base64url'));
  }
});

// 패딩 0/1/2개(길이 3/2/1 나머지)와 url-safe 문자(-, _)가 나오는 고정 값.
test('패딩·url-safe 문자 고정 값', () => {
  for (const [hex, expected] of [
    ['', ''],
    ['ff', '_w'],
    ['fbff', '-_8'],
    ['fbefbe', '----'],
    ['ffffff', '____'],
  ]) {
    const bytes = Buffer.from(hex, 'hex');
    expect(base64UrlEncode(bytes)).toBe(expected);
    expect(Buffer.from(base64Decode(expected))).toEqual(bytes);
    expect(Buffer.from(base64Decode(bytes.toString('base64')))).toEqual(bytes);
  }
});

test('잘못된 base64 형식은 예외', () => {
  for (const bad of ['A', 'AAAAA', 'AA AA', 'AA\nAA', 'AA*A', 'A=A=']) expect(() => base64Decode(bad)).toThrow(/Invalid base64/);
});

test('P-256 DER 서명 → JWS ES256이 표준 검증을 통과한다', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  // 서버가 받는 공개키 형식: SPKI DER base64url.
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  expect(toBase64Url(spki.toString('base64'))).toBe(spki.toString('base64url'));
  expect(createPublicKey({ key: spki, format: 'der', type: 'spki' })).toBeTruthy();

  const header = { alg: 'ES256', typ: 'JWT' };
  const claims = { nonce: 'n', aud: 'test', azp: 'app', purpose: 'LOGIN', dih: 'h', iat: 1 };
  for (let i = 0; i < 500; i += 1) {
    const input = jwsSigningInput(header, { ...claims, nonce: `n-${i}` });
    const der = sign('sha256', Buffer.from(input, 'utf8'), privateKey);
    const jws = assembleJws(input, der.toString('base64'));
    const [encodedHeader, encodedClaims, encodedSignature] = jws.split('.');
    expect(JSON.parse(Buffer.from(encodedHeader, 'base64url').toString())).toEqual(header);
    expect(JSON.parse(Buffer.from(encodedClaims, 'base64url').toString()).nonce).toBe(`n-${i}`);
    const raw = Buffer.from(encodedSignature, 'base64url');
    expect(raw).toHaveLength(64);
    expect(verify('sha256', Buffer.from(`${encodedHeader}.${encodedClaims}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, raw)).toBe(true);
  }
});

// 무작위 서명으로는 드물게만 나오는 경우를 고정: r이 31바이트(앞을 0으로 채움), s는 부호 바이트 0x00이 붙은 33바이트.
test('짧은 r·부호 바이트가 붙은 s도 32바이트씩으로 맞춘다', () => {
  const r = Buffer.alloc(31, 0x11);
  const s = Buffer.alloc(32, 0x22);
  s[0] = 0x80;
  const der = Buffer.concat([Buffer.from([0x30, 2 + r.length + 2 + 33, 0x02, r.length]), r, Buffer.from([0x02, 33, 0x00]), s]);
  expect(Buffer.from(derToJoseSignature(der))).toEqual(Buffer.concat([Buffer.from([0x00]), r, s]));
});

test('잘못된 DER은 거부한다', () => {
  expect(() => derToJoseSignature(Uint8Array.from([0x31, 0x00]))).toThrow();
  expect(() => derToJoseSignature(Uint8Array.from([0x30, 0x06, 0x02, 0x01, 0x01, 0x02, 0x01]))).toThrow();
});

test('용도·aud·azp가 모두 기대값일 때만 서명한다', () => {
  const ok = { purpose: 'LOGIN', aud: CHALLENGE_AUDIENCE, azp: CHALLENGE_AUTHORIZED_PARTY };
  expect(CHALLENGE_AUDIENCE).toBe('merchant-api');
  expect(CHALLENGE_AUTHORIZED_PARTY).toBe('korpay-merchant-app');
  expect(isSignableChallenge(ok, 'LOGIN')).toBe(true);
  expect(isSignableChallenge({ ...ok, purpose: 'ENROLL' }, 'ENROLL')).toBe(true);
  expect(isSignableChallenge(ok, 'ENROLL')).toBe(false);
  expect(isSignableChallenge({ ...ok, aud: 'demo-api' }, 'LOGIN')).toBe(false);
  expect(isSignableChallenge({ ...ok, azp: 'app.demo.merchant' }, 'LOGIN')).toBe(false);
  expect(isSignableChallenge({ ...ok, aud: 'MERCHANT-API' }, 'LOGIN')).toBe(false);
  expect(isSignableChallenge({ ...ok, azp: '' }, 'LOGIN')).toBe(false);
});
