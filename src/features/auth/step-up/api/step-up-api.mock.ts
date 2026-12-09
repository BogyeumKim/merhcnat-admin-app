import { ApiError } from '@/shared/api/errors';
import { subscribeAccessToken } from '@/shared/api/session-token';

import type { StepUpApi } from './step-up-api';

/**
 * 서버가 없을 때(`EXPO_PUBLIC_API_MOCK=1`) 쓰는 step-up 대역(서버 5845f0f 규칙을 흉내).
 * - 생체 등록 챌린지는 로그인 토큰을 받은 뒤 5분이 지났고 step-up 성공 표시가 없으면 400 `STEP_UP_REQUIRED`(`assertMockStepUpForEnroll`).
 *   이 모듈은 처음 쓰일 때 불러오므로, 그 전에 받은 토큰은 불러온 시각을 발급 시각으로 본다.
 * - 코드: 000000 = 정상, 999999 = 입력 시간 지남, 그 외 = 오류(5번째는 `ACCOUNT_LOCKED`). 발송은 step-up 하나에 5회까지.
 * 값은 앱 실행 동안 메모리에만 있다.
 */
const STEP_UP_AFTER_MS = 5 * 60 * 1000;
const VERIFIED_FOR_MS = 5 * 60 * 1000;
const SESSION_FOR_MS = 5 * 60 * 1000;
const MAX_SENDS = 5;
const MAX_WRONG = 5;

let tokenIssuedAt = Date.now();
let verifiedUntil = 0;
let session: { until: number; sends: number; wrong: number; codeUntil: number } | null = null;

subscribeAccessToken((token) => {
  tokenIssuedAt = Date.now();
  verifiedUntil = 0;
  session = null;
  if (token === null) tokenIssuedAt = 0;
});

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 450));
const fail = (code: 'STEP_UP_EXPIRED' | 'STEP_UP_OTP_EXPIRED' | 'STEP_UP_SEND_LIMIT_EXCEEDED' | 'ACCOUNT_LOCKED' | 'STEP_UP_REQUIRED') =>
  new ApiError({ status: 400, code });

function activeSession() {
  if (!session || session.until < Date.now()) throw fail('STEP_UP_EXPIRED');
  return session;
}

/** 생체 등록 챌린지 직전(`biometric-api.mock`): 토큰이 5분 넘었으면 step-up 성공 표시가 있어야 하고, 표시는 한 번 쓰면 사라진다. */
export function assertMockStepUpForEnroll() {
  const now = Date.now();
  if (now - tokenIssuedAt <= STEP_UP_AFTER_MS) return;
  if (verifiedUntil < now) throw fail('STEP_UP_REQUIRED');
  verifiedUntil = 0;
}

export const mockStepUpApi: StepUpApi = {
  async start() {
    await wait();
    session = { until: Date.now() + SESSION_FOR_MS, sends: 0, wrong: 0, codeUntil: 0 };
    return {
      methods: [
        { method: 'KAKAO', destination: '010-****-0000' },
        { method: 'SMS', destination: '010-****-0000' },
        { method: 'EMAIL', destination: 'te****@example.com' },
      ],
      expiresInSeconds: SESSION_FOR_MS / 1000,
    };
  },

  async sendCode({ channel }) {
    await wait();
    const current = activeSession();
    if (current.sends >= MAX_SENDS) throw fail('STEP_UP_SEND_LIMIT_EXCEEDED');
    current.sends += 1;
    current.codeUntil = Date.now() + 180 * 1000;
    return { expiresInSeconds: 180, resendAfterSeconds: 15, destination: channel === 'EMAIL' ? 'te****@example.com' : '010-****-0000' };
  },

  async verifyCode({ code }) {
    await wait();
    const current = activeSession();
    if (code === '999999' || current.codeUntil < Date.now()) throw fail('STEP_UP_OTP_EXPIRED');
    if (code !== '000000') {
      current.wrong += 1;
      if (current.wrong >= MAX_WRONG) throw fail('ACCOUNT_LOCKED');
      throw new ApiError({ status: 400, code: 'STEP_UP_OTP_INVALID', extras: { remainingAttempts: MAX_WRONG - current.wrong } });
    }
    session = null;
    verifiedUntil = Date.now() + VERIFIED_FOR_MS;
    return { expiresInSeconds: VERIFIED_FOR_MS / 1000 };
  },
};
