import { apiTokenJson } from '@/shared/api/client';
import { ApiError } from '@/shared/api/errors';
import { getAccessToken, setAccessToken } from '@/shared/api/session-token';
import { env } from '@/shared/config/env';
import { identifyAnalyticsUser } from '@/shared/observability/analytics';

import { completeLogin } from '../../session/api/login-completion';
import { UserType } from '../../session/model/user-type';
import { serverLoginSuccessSchema, serverPasswordChangedSchema, type Authenticated } from '../../shared/model/schemas';

export type ChangePasswordInput = { currentPassword: string; newPassword: string };

/**
 * `POST /api/users/me/password` (Bearer) `{ currentPassword, newPassword }`: 200 `{ accessToken }`(세션 교체).
 * 응답을 수락한 뒤 메모리 토큰을 교체한다. 실패는 오류 envelope의 `code`를 가진 `ApiError`로 도착한다:
 * 400 `CURRENT_PASSWORD_INVALID`(`remainingAttempts`, 5회 잠금에 포함), 400 `PASSWORD_POLICY_VIOLATION`(`violations`: LENGTH | CHARSET | CONTAINS_USER_ID), 400 `PASSWORD_REUSED`,
 * 400 `ACCOUNT_LOCKED`(5번째 틀린 현재 비밀번호로 이 요청에서 잠김, 서버가 세션을 이미 삭제), 400 `ACCOUNT_SUSPENDED`·`LOGIN_NOT_ALLOWED`
 * (세션은 남지만 계속 쓸 수 없음), 401(세션 종료). 잠김·정지·로그인 불가는 모두 앱이 로컬 로그아웃한다(`routeBlockingError`, `use-change-password`).
 * 서버 판정이 최종이며 화면의 검사는 힌트일 뿐이다.
 */
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  if (__DEV__ && env.apiMock) return mockChangePassword(input);
  const { data, adoptIssuedToken } = await apiTokenJson('/api/users/me/password', serverPasswordChangedSchema, {
    method: 'POST',
    body: input,
  });
  adoptIssuedToken(data.accessToken);
  // 새 토큰이 실제로 적용됐을 때만(요청 중 로그아웃했으면 건너뜀).
  if (getAccessToken() === data.accessToken) identifyAnalyticsUser(data.analyticsId);
}

/** 개발 전용 대역의 연속 오류 횟수(서버처럼 5번째에 잠김). 성공하면 0. */
let mockWrongInARow = 0;

/**
 * 개발 전용 대역(`EXPO_PUBLIC_API_MOCK=1`). 현재 비밀번호 입력값으로 서버 응답을 고른다:
 * `wrong` 4회까지 `CURRENT_PASSWORD_INVALID`, 5번째 `ACCOUNT_LOCKED` · `locked` 바로 `ACCOUNT_LOCKED` · `suspended` `ACCOUNT_SUSPENDED`
 * · `notallowed` `LOGIN_NOT_ALLOWED` · 새 비밀번호가 현재와 같으면 `PASSWORD_REUSED` · 그 밖은 성공.
 */
async function mockChangePassword(input: ChangePasswordInput) {
  await new Promise<void>((resolve) => setTimeout(resolve, 450));
  const lockedNow = () =>
    new ApiError({ status: 400, code: 'ACCOUNT_LOCKED', extras: { userIdMasked: 'moc**ser', lockedAt: new Date().toISOString() } });
  switch (input.currentPassword) {
    case 'wrong':
      mockWrongInARow += 1;
      if (mockWrongInARow >= 5) {
        mockWrongInARow = 0;
        throw lockedNow();
      }
      throw new ApiError({ status: 400, code: 'CURRENT_PASSWORD_INVALID', extras: { remainingAttempts: 5 - mockWrongInARow } });
    case 'locked':
      throw lockedNow();
    case 'suspended':
      throw new ApiError({ status: 400, code: 'ACCOUNT_SUSPENDED' });
    case 'notallowed':
      throw new ApiError({ status: 400, code: 'LOGIN_NOT_ALLOWED' });
  }
  if (input.newPassword === input.currentPassword) throw new ApiError({ status: 400, code: 'PASSWORD_REUSED' });
  mockWrongInARow = 0;
  // 서버의 `accessToken`(새 토큰)으로 세션을 교체하는 것에 해당한다.
  setAccessToken('mock-access-token-rotated');
}

/** `signal`이 중단되면 응답이 와도 토큰을 적용하지 않는다(`apiTokenJson`, `temp-password-vault`). */
export type ChangeTempPasswordInput = ChangePasswordInput & { challengeToken: string; signal: AbortSignal };

/**
 * `POST /api/auth/password/temp`(Bearer 없음) `{ challengeToken, currentPassword, newPassword }`: 200 `step: SUCCESS` + `accessToken` =
 * 변경과 로그인 완료(로그인 완료와 같은 본문). 실패: 400 `CURRENT_PASSWORD_INVALID`(`remainingAttempts`, 로그인·코드 오류와 합산 5회 잠금),
 * 400 `PASSWORD_POLICY_VIOLATION`, 400 `PASSWORD_REUSED`, 401 `CHALLENGE_EXPIRED`(로그인부터 다시), 400 `ACCOUNT_LOCKED`.
 */
export async function changeTempPassword({ signal, ...input }: ChangeTempPasswordInput): Promise<Authenticated> {
  // 개발 전용 대역: 임시 비밀번호가 `wrong`이면 실패, 새 비밀번호가 같으면 재사용 오류, 아니면 로그인 완료.
  if (__DEV__ && env.apiMock) {
    await new Promise<void>((resolve) => setTimeout(resolve, 450));
    // 실제 클라이언트처럼 호출자가 중단한 요청은 결과(토큰 적용 포함)를 남기지 않는다.
    if (signal.aborted) throw new Error('Aborted');
    if (input.currentPassword === 'wrong') {
      throw new ApiError({ status: 400, code: 'CURRENT_PASSWORD_INVALID', extras: { remainingAttempts: 4 } });
    }
    if (input.newPassword === input.currentPassword) throw new ApiError({ status: 400, code: 'PASSWORD_REUSED' });
    // 서버의 `accessToken` 적용에 해당한다.
    setAccessToken('mock-access-token');
    return { status: 'AUTHENTICATED', userType: UserType.Mid, biometric: { eligible: true, enrolled: false } };
  }
  const { data, adoptIssuedToken } = await apiTokenJson('/api/auth/password/temp', serverLoginSuccessSchema, {
    method: 'POST',
    body: input,
    signal,
  });
  return completeLogin(data, adoptIssuedToken);
}
