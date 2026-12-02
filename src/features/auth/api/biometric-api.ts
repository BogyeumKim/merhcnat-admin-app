import { z } from 'zod';

import { apiJson, apiTokenJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { completeLogin, toTempPasswordRequired } from './login-completion';
import type { DeviceInfo } from '../model/device-info';
import { serverVerifyStepSchema, type VerifyApiResult } from '../model/schemas';

/** 서버가 준 일회용 서명 요청. `payload`는 해석하지 않고 UTF-8 그대로 서명한다(서버가 검증 때 다시 만든다). 로그에 남기지 않는다. */
export type BiometricChallenge = { challengeId: string; payload: string; expiresInSeconds: number };

export type BiometricApi = {
  /** 등록 챌린지(Bearer). 이 세션(jti)·이 기기에서만 쓸 수 있다. */
  requestEnrollChallenge(): Promise<BiometricChallenge>;
  /** 새 공개키 등록(재등록은 덮어씀). `signature`는 챌린지 payload를 새 키로 서명한 소유 증명. */
  enroll(input: { challengeId: string; publicKey: string; signature: string; deviceSecret: string; platform: DeviceInfo['platform'] }): Promise<void>;
  /** 서버 등록 해제(멱등). */
  remove(): Promise<void>;
  /** 로그인 챌린지(토큰 없음). 등록 여부와 관계없이 항상 발급된다. */
  requestLoginChallenge(device: DeviceInfo): Promise<BiometricChallenge>;
  /** 생체 로그인: 기존 로그인과 같은 단계 본문(SUCCESS | PASSWORD_CHANGE_REQUIRED). 실패는 401 `BIOMETRIC_INVALID` 하나. */
  login(input: { challengeId: string; signature: string; device: DeviceInfo }): Promise<VerifyApiResult>;
};

const challengeSchema = z.looseObject({
  challengeId: z.string().min(1),
  payload: z.string().min(1),
  expiresInSeconds: z.number().positive(),
});
const enrolledSchema = z.looseObject({ enrolled: z.literal(true) });
const removedSchema = z.looseObject({ enrolled: z.literal(false) });

/**
 * 생체(기기 키 서명) 로그인 API. 서버 계약이 바뀌면 이 파일만 고친다. 설계: `docs/architecture/biometric-login.md`.
 * - `POST /api/users/me/biometric/challenge`(Bearer, 본문 없음) → `{ challengeId, payload, expiresInSeconds }`
 * - `POST /api/users/me/biometric`(Bearer) `{ challengeId, publicKey(SPKI base64url), signature(DER base64url), deviceSecret, platform }`
 *   → `{ enrolled: true, keyId }`. 400 `BIOMETRIC_CHALLENGE_INVALID`·`BIOMETRIC_KEY_INVALID`·`DEVICE_NOT_FOUND`·`DEVICE_NOT_VERIFIED`·`UNSUPPORTED_LOGIN_TYPE`
 * - `DELETE /api/users/me/biometric`(Bearer) → `{ enrolled: false }`(멱등)
 * - `POST /api/auth/biometric/challenge` `{ device }` → 챌린지
 * - `POST /api/auth/biometric/login` `{ challengeId, signature, device(deviceSecret, integrity 포함) }` → 로그인 단계 본문
 * 서명·공개키·payload·challengeId·deviceSecret은 로그에 남기지 않는다(서버 Logbook도 가린다).
 */
const realBiometricApi: BiometricApi = {
  requestEnrollChallenge: () => apiJson('/api/users/me/biometric/challenge', challengeSchema, { method: 'POST' }),

  enroll: async (input) => {
    await apiJson('/api/users/me/biometric', enrolledSchema, { method: 'POST', body: input });
  },

  remove: async () => {
    await apiJson('/api/users/me/biometric', removedSchema, { method: 'DELETE' });
  },

  // 챌린지는 기기 식별만 필요하다: 비밀키는 로그인 요청에만 싣고(노출 줄이기), 무결성 nonce는 일회용이라 로그인 요청에서 쓴다.
  requestLoginChallenge: ({ integrity: _integrity, deviceSecret: _deviceSecret, ...device }) =>
    apiJson('/api/auth/biometric/challenge', challengeSchema, { method: 'POST', body: { device } }),

  login: async ({ challengeId, signature, device }) => {
    const { data, adoptIssuedToken } = await apiTokenJson('/api/auth/biometric/login', serverVerifyStepSchema, {
      method: 'POST',
      body: { challengeId, signature, device },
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
