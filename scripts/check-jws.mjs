// 생체 로그인 JWS 조립(`src/features/auth/biometric/model/jws.ts`) 자체 검사(`node:test`). 실행: `npm run check:jws` (Node 23.6+ 타입 제거로 .ts를 바로 불러온다).
// 1) base64/base64url 인코딩이 Node Buffer와 같은지 2) Node가 만든 P-256 DER 서명을 r‖s로 바꾼 JWS가 표준 검증(ieee-p1363)을 통과하는지
// (r·s 앞자리가 0인 경우가 나오도록 여러 번 반복) 3) 잘못된 DER을 거부하는지 4) 용도·aud·azp가 기대값일 때만 서명하는지 확인한다.
import assert from 'node:assert/strict';
import { createPublicKey, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';
import { test } from 'node:test';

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
} from '../src/features/auth/biometric/model/jws.ts';

test('base64/base64url이 Node Buffer와 같다', () => {
  for (let length = 0; length < 70; length += 1) {
    const bytes = randomBytes(length);
    assert.equal(base64UrlEncode(bytes), bytes.toString('base64url'));
    assert.deepEqual(Buffer.from(base64Decode(bytes.toString('base64'))), bytes);
    assert.deepEqual(Buffer.from(base64Decode(bytes.toString('base64url'))), bytes);
    assert.equal(toBase64Url(bytes.toString('base64')), bytes.toString('base64url'));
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
    assert.equal(base64UrlEncode(bytes), expected);
    assert.deepEqual(Buffer.from(base64Decode(expected)), bytes);
    assert.deepEqual(Buffer.from(base64Decode(bytes.toString('base64'))), bytes);
  }
});

test('잘못된 base64 형식은 예외', () => {
  for (const bad of ['A', 'AAAAA', 'AA AA', 'AA\nAA', 'AA*A', 'A=A=']) assert.throws(() => base64Decode(bad), /Invalid base64/);
});

test('P-256 DER 서명 → JWS ES256이 표준 검증을 통과한다', (t) => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  // 서버가 받는 공개키 형식: SPKI DER base64url.
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  assert.equal(toBase64Url(spki.toString('base64')), spki.toString('base64url'));
  assert.ok(createPublicKey({ key: spki, format: 'der', type: 'spki' }));

  const header = { alg: 'ES256', typ: 'JWT' };
  const claims = { nonce: 'n', aud: 'test', azp: 'app', purpose: 'LOGIN', dih: 'h', iat: 1 };
  let shortIntegers = 0;
  for (let i = 0; i < 500; i += 1) {
    const input = jwsSigningInput(header, { ...claims, nonce: `n-${i}` });
    const der = sign('sha256', Buffer.from(input, 'utf8'), privateKey);
    if (der[3] !== 0x21 && der[3] !== 0x20) shortIntegers += 1;
    const jws = assembleJws(input, der.toString('base64'));
    const [encodedHeader, encodedClaims, encodedSignature] = jws.split('.');
    assert.deepEqual(JSON.parse(Buffer.from(encodedHeader, 'base64url').toString()), header);
    assert.equal(JSON.parse(Buffer.from(encodedClaims, 'base64url').toString()).nonce, `n-${i}`);
    const raw = Buffer.from(encodedSignature, 'base64url');
    assert.equal(raw.length, 64);
    assert.ok(verify('sha256', Buffer.from(`${encodedHeader}.${encodedClaims}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, raw));
  }
  t.diagnostic(`500 signatures, ${shortIntegers} with a short r or s`);
});

test('잘못된 DER은 거부한다', () => {
  assert.throws(() => derToJoseSignature(Uint8Array.from([0x31, 0x00])));
  assert.throws(() => derToJoseSignature(Uint8Array.from([0x30, 0x06, 0x02, 0x01, 0x01, 0x02, 0x01])));
});

test('용도·aud·azp가 모두 기대값일 때만 서명한다', () => {
  const ok = { purpose: 'LOGIN', aud: CHALLENGE_AUDIENCE, azp: CHALLENGE_AUTHORIZED_PARTY };
  assert.equal(CHALLENGE_AUDIENCE, 'merchant-api');
  assert.equal(CHALLENGE_AUTHORIZED_PARTY, 'korpay-merchant-app');
  assert.equal(isSignableChallenge(ok, 'LOGIN'), true);
  assert.equal(isSignableChallenge({ ...ok, purpose: 'ENROLL' }, 'ENROLL'), true);
  assert.equal(isSignableChallenge(ok, 'ENROLL'), false);
  assert.equal(isSignableChallenge({ ...ok, aud: 'demo-api' }, 'LOGIN'), false);
  assert.equal(isSignableChallenge({ ...ok, azp: 'app.demo.merchant' }, 'LOGIN'), false);
  assert.equal(isSignableChallenge({ ...ok, aud: 'MERCHANT-API' }, 'LOGIN'), false);
  assert.equal(isSignableChallenge({ ...ok, azp: '' }, 'LOGIN'), false);
});
