import { z } from 'zod';

import { apiJson, apiTokenJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { completeLogin, toTempPasswordRequired } from '../../session/api/login-completion';
import type { DeviceInfo } from '../../session/model/device-info';
import { biometricChallengeSchema, serverVerifyStepSchema, type BiometricChallenge, type VerifyApiResult } from '../../shared/model/schemas';

export type BiometricApi = {
  /** 등록 챌린지(Bearer). 이 세션(jti)·이 기기에서만 쓸 수 있다. */
  requestEnrollChallenge(): Promise<BiometricChallenge>;
  /**
   * 새 공개키 등록(재등록은 덮어씀). `jws`는 챌린지 claims를 새 키로 서명한 소유 증명.
   * 돌려주는 `keyId`는 서버가 계산한 SHA-256(SPKI DER) 소문자 hex 64자(없거나 형식이 다르면 `null`).
   */
  enroll(input: { challengeId: string; publicKey: string; jws: string; deviceSecret: string; platform: DeviceInfo['platform'] }): Promise<{ keyId: string | null }>;
  /** 서버 등록 해제(멱등). */
  remove(): Promise<void>;
  /**
   * 로그인 중 생체 확인(`MFA_REQUIRED`의 `biometric`, 인증번호 대신). 기존 로그인과 같은 단계 본문(SUCCESS | PASSWORD_CHANGE_REQUIRED).
   * `signal`이 중단되면 응답이 와도 토큰을 적용하지 않는다(`apiTokenJson`, `challenge-vault`).
   */
  verify(input: { challengeToken: string; challengeId: string; jws: string; deviceSecret: string; signal?: AbortSignal }): Promise<VerifyApiResult>;
};

/** keyId 형식: SHA-256 소문자 hex 64자. 어긋나면 등록 성공은 그대로 두고 keyId만 버린다. */
const enrolledSchema = z.looseObject({
  enrolled: z.literal(true),
  keyId: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .nullish()
    .catch(null),
});
const removedSchema = z.looseObject({ enrolled: z.literal(false) });

/**
 * 생체(기기 키 서명) API. 서버 계약이 바뀌면 이 파일(과 `schemas.ts`의 생체 스키마)만 고친다. 설계: `docs/architecture/biometric-login.md`.
 * 서명 형식은 JWS compact ES256(RFC 7515/7518/7519, 서버 커밋 6d99546·2729139): 헤더 `alg` ES256, `typ` JWT, 서명 r‖s 64바이트.
 * - `POST /api/users/me/biometric/challenge`(Bearer, 본문 없음) → `{ challengeId, expiresInSeconds, claims: { nonce, aud, azp, purpose, dih } }`
 * - `POST /api/users/me/biometric`(Bearer) `{ challengeId, publicKey(SPKI DER base64url), jws, deviceSecret, platform }`
 *   → `{ enrolled: true, keyId }`. 400 `BIOMETRIC_CHALLENGE_INVALID`·`BIOMETRIC_KEY_INVALID`·`DEVICE_NOT_FOUND`·`DEVICE_NOT_VERIFIED`·`UNSUPPORTED_LOGIN_TYPE`
 * - `DELETE /api/users/me/biometric`(Bearer) → `{ enrolled: false }`(멱등)
 * - `POST /api/auth/biometric/verify` `{ challengeToken, challengeId, jws, deviceSecret }`(기기는 challengeToken이 정함) → 로그인 단계 본문
 *   (`SUCCESS`도 인증번호 검증처럼 새 deviceSecret을 준다(회전, 서버 2eb8a6c): `completeLogin`이 저장. 또는 `PASSWORD_CHANGE_REQUIRED`). 실패: 401 `BIOMETRIC_INVALID`(사유 구분 없음, 서명·claims
 *   실패는 5회 잠금에 합산, 서버 등록은 유지), challengeToken 만료·교체는 otp/verify와 같은 코드(401 `CHALLENGE_EXPIRED` 등), 400 `ACCOUNT_LOCKED`·`ACCOUNT_SUSPENDED`.
 *   서버 확정 계약(서버 커밋 d042547). 생체 성공 뒤 같은 challengeToken의 인증번호는 401 `CHALLENGE_EXPIRED`(반대도 같음).
 * JWS·공개키·claims·challengeId·challengeToken·deviceSecret은 로그에 남기지 않는다(서버 Logbook도 가린다).
 */
const realBiometricApi: BiometricApi = {
  requestEnrollChallenge: () => apiJson('/api/users/me/biometric/challenge', biometricChallengeSchema, { method: 'POST' }),

  enroll: async (input) => {
    const data = await apiJson('/api/users/me/biometric', enrolledSchema, { method: 'POST', body: input });
    return { keyId: data.keyId ?? null };
  },

  remove: async () => {
    await apiJson('/api/users/me/biometric', removedSchema, { method: 'DELETE' });
  },

  verify: async ({ challengeToken, challengeId, jws, deviceSecret, signal }) => {
    const { data, adoptIssuedToken } = await apiTokenJson('/api/auth/biometric/verify', serverVerifyStepSchema, {
      method: 'POST',
      body: { challengeToken, challengeId, jws, deviceSecret },
      signal,
    });
    return data.step === 'SUCCESS' ? completeLogin(data, adoptIssuedToken) : toTempPasswordRequired(data);
  },
};

/** 개발 전용 대역(`EXPO_PUBLIC_API_MOCK=1`)은 동적 import로 불러 릴리스 번들에 들어가지 않는다(`__DEV__` 분기 제거). */
async function implementation(): Promise<BiometricApi> {
  if (__DEV__ && env.apiMock) return (await import('./biometric-api.mock')).mockBiometricApi;
  return realBiometricApi;
}

export const biometricApi: BiometricApi = {
  requestEnrollChallenge: async () => (await implementation()).requestEnrollChallenge(),
  enroll: async (input) => (await implementation()).enroll(input),
  remove: async () => (await implementation()).remove(),
  verify: async (input) => (await implementation()).verify(input),
};
