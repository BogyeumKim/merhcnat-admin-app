import { z } from 'zod';

import { apiJson, apiTokenJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { completeLogin, toTempPasswordRequired } from './login-completion';
import type { DeviceInfo } from '../model/device-info';
import { serverVerifyStepSchema, type VerifyApiResult } from '../model/schemas';

/**
 * 서버가 준 일회용 서명 요청. `claims`는 해석하지 않고 그대로 JWS claims에 복사하고, 서명할 때 `iat`만 더한다(`biometric-login.ts`).
 * 로그에 남기지 않는다.
 */
export type BiometricChallenge = {
  challengeId: string;
  claims: Record<string, unknown>;
  expiresInSeconds: number;
};

export type BiometricApi = {
  /** 등록 챌린지(Bearer). 이 세션(jti)·이 기기에서만 쓸 수 있다. */
  requestEnrollChallenge(): Promise<BiometricChallenge>;
  /** 새 공개키 등록(재등록은 덮어씀). `jws`는 챌린지 claims를 새 키로 서명한 소유 증명. */
  enroll(input: { challengeId: string; publicKey: string; jws: string; deviceSecret: string; platform: DeviceInfo['platform'] }): Promise<void>;
  /** 서버 등록 해제(멱등). */
  remove(): Promise<void>;
  /** 로그인 챌린지(토큰 없음). 등록 여부와 관계없이 항상 발급된다. */
  requestLoginChallenge(device: DeviceInfo): Promise<BiometricChallenge>;
  /** 생체 로그인: 기존 로그인과 같은 단계 본문(SUCCESS | PASSWORD_CHANGE_REQUIRED). 실패는 401 `BIOMETRIC_INVALID` 하나. */
  login(input: { challengeId: string; jws: string; device: DeviceInfo }): Promise<VerifyApiResult>;
};

/**
 * 챌린지 응답(등록·로그인 공통, DPoP RFC 9449 방식 claims). 필수 claims만 검증하고 나머지 필드도 그대로 둔다(`looseObject`).
 */
const challengeSchema = z.looseObject({
  challengeId: z.string().min(1),
  expiresInSeconds: z.number().positive(),
  claims: z.looseObject({
    nonce: z.string().min(1),
    aud: z.string().min(1),
    azp: z.string().min(1),
    purpose: z.string().min(1),
    dih: z.string().min(1),
  }),
});

const toChallenge = ({ challengeId, claims, expiresInSeconds }: z.infer<typeof challengeSchema>): BiometricChallenge => ({
  challengeId,
  claims,
  expiresInSeconds,
});

const enrolledSchema = z.looseObject({ enrolled: z.literal(true) });
const removedSchema = z.looseObject({ enrolled: z.literal(false) });

/**
 * 생체(기기 키 서명) 로그인 API. 서버 계약이 바뀌면 이 파일만 고친다. 설계: `docs/architecture/biometric-login.md`.
 * 서명 형식은 JWS compact ES256(RFC 7515/7518/7519, 2026-12-02 사용자 결정). 서버 확정 계약(서버 커밋 6d99546·2729139):
 * 헤더 `alg`는 ES256, `typ`은 없거나 JWT, `kid`는 넣으면 keyId와 같아야 한다. 서명은 r‖s 64바이트(DER 거부). claims `aud`·`azp`는 서버 값을 그대로 쓴다.
 * - `POST /api/users/me/biometric/challenge`(Bearer, 본문 없음) → `{ challengeId, expiresInSeconds, claims: { nonce, aud, azp, purpose, dih } }`
 * - `POST /api/users/me/biometric`(Bearer) `{ challengeId, publicKey(SPKI DER base64url), jws, deviceSecret, platform }`
 *   → `{ enrolled: true, keyId }`. 400 `BIOMETRIC_CHALLENGE_INVALID`·`BIOMETRIC_KEY_INVALID`·`DEVICE_NOT_FOUND`·`DEVICE_NOT_VERIFIED`·`UNSUPPORTED_LOGIN_TYPE`
 * - `DELETE /api/users/me/biometric`(Bearer) → `{ enrolled: false }`(멱등)
 * - `POST /api/auth/biometric/challenge` `{ device }` → 챌린지
 * - `POST /api/auth/biometric/login` `{ challengeId, jws, device(deviceSecret, integrity 포함) }` → 로그인 단계 본문
 * JWS·공개키·challenge 값·deviceSecret은 로그에 남기지 않는다(서버 Logbook도 가린다).
 */
const realBiometricApi: BiometricApi = {
  requestEnrollChallenge: async () => toChallenge(await apiJson('/api/users/me/biometric/challenge', challengeSchema, { method: 'POST' })),

  enroll: async (input) => {
    await apiJson('/api/users/me/biometric', enrolledSchema, { method: 'POST', body: input });
  },

  remove: async () => {
    await apiJson('/api/users/me/biometric', removedSchema, { method: 'DELETE' });
  },

  // 챌린지는 기기 식별만 필요하다: 비밀키는 로그인 요청에만 싣고(노출 줄이기), 무결성 nonce는 일회용이라 로그인 요청에서 쓴다.
  requestLoginChallenge: async ({ integrity: _integrity, deviceSecret: _deviceSecret, ...device }) =>
    toChallenge(await apiJson('/api/auth/biometric/challenge', challengeSchema, { method: 'POST', body: { device } })),

  login: async ({ challengeId, jws, device }) => {
    const { data, adoptIssuedToken } = await apiTokenJson('/api/auth/biometric/login', serverVerifyStepSchema, {
      method: 'POST',
      body: { challengeId, jws, device },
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
  requestLoginChallenge: async (device) => (await implementation()).requestLoginChallenge(device),
  login: async (input) => (await implementation()).login(input),
};
