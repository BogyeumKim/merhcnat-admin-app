import { apiJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import {
  serverSendCodeSchema,
  stepUpStartSchema,
  stepUpVerifiedSchema,
  type ChallengeMethod,
  type ChallengeOption,
  type SendCodeResult,
} from '../../shared/model/schemas';

export type StepUpApi = {
  /** step-up 시작: 인증번호를 받을 수 있는 수단(로그인 `MFA_REQUIRED.channels`와 같은 형식). */
  start(): Promise<{ methods: ChallengeOption[]; expiresInSeconds: number }>;
  sendCode(input: { channel: ChallengeMethod }): Promise<SendCodeResult>;
  /** 성공하면 `expiresInSeconds` 안에 등록 챌린지를 요청해야 한다(성공 표시는 한 번 쓰면 사라진다). */
  verifyCode(input: { code: string }): Promise<{ expiresInSeconds: number }>;
};

/**
 * 생체 등록 전 본인 확인(step-up, 서버 5845f0f). 모두 Bearer이고 오류는 모두 400이다. step-up 상태는 서버 세션에 있고 앱은 토큰을 받지 않는다.
 * - `POST /api/users/me/step-up`(본문 없음) → `{ channels: [{ channel, destination }], expiresInSeconds: 300 }`. 400 `UNSUPPORTED_LOGIN_TYPE`
 * - `POST /api/users/me/step-up/otp/send` `{ channel }` → `{ channel, maskedDestination, expiresInSeconds: 180, resendAfterSeconds }`.
 *   400 `STEP_UP_EXPIRED`(시작부터 다시)·`OTP_CHANNEL_INVALID`·`STEP_UP_SEND_LIMIT_EXCEEDED`(다시 로그인)
 * - `POST /api/users/me/step-up/otp/verify` `{ otp }` → `{ verified: true, expiresInSeconds: 300 }`.
 *   400 `STEP_UP_EXPIRED`·`STEP_UP_OTP_EXPIRED`(다시 발송)·`STEP_UP_OTP_INVALID`(`remainingAttempts`, 쓰지 않음)·`ACCOUNT_LOCKED`(로그인과 같은 5회 카운터,
 *   이후 요청은 401 `SESSION_EXPIRED`)
 * 인증번호와 수신처는 로그에 남기지 않는다.
 */
const realStepUpApi: StepUpApi = {
  start: async () => {
    const data = await apiJson('/api/users/me/step-up', stepUpStartSchema, { method: 'POST' });
    return { methods: data.channels, expiresInSeconds: data.expiresInSeconds };
  },

  sendCode: async ({ channel }) => {
    const data = await apiJson('/api/users/me/step-up/otp/send', serverSendCodeSchema, { method: 'POST', body: { channel } });
    return {
      expiresInSeconds: data.expiresInSeconds,
      resendAfterSeconds: data.resendAfterSeconds,
      destination: data.maskedDestination ?? data.maskedPhone,
    };
  },

  verifyCode: async ({ code: otp }) => {
    const data = await apiJson('/api/users/me/step-up/otp/verify', stepUpVerifiedSchema, { method: 'POST', body: { otp } });
    return { expiresInSeconds: data.expiresInSeconds };
  },
};

/** 개발 전용 대역(`EXPO_PUBLIC_API_MOCK=1`)은 동적 import로 불러 릴리스 번들에 들어가지 않는다. */
async function implementation(): Promise<StepUpApi> {
  if (__DEV__ && env.apiMock) return (await import('./step-up-api.mock')).mockStepUpApi;
  return realStepUpApi;
}

export const stepUpApi: StepUpApi = {
  start: async () => (await implementation()).start(),
  sendCode: async (input) => (await implementation()).sendCode(input),
  verifyCode: async (input) => (await implementation()).verifyCode(input),
};
