import { ApiError } from '@/shared/api/errors';
import { getSessionGeneration, notifyUnauthorized, setAccessToken } from '@/shared/api/session-token';

import type { AuthApi } from './auth-api.types';
import { isMockBiometricEnrolled, mockBiometricChallenge, mockBiometricKeyIdPrefix, mockDeviceSecret } from '../../biometric/api/biometric-api.mock';
import { completeLogin } from '../../session/api/login-completion';
import { UserType } from '../../session/model/user-type';
import type { Authenticated, ChallengeOption, DeviceState, LoginApiResult, ServerLoginSuccess } from '../../shared/model/schemas';
import { maskUserId } from '../model/mask-user-id';

/**
 * 서버가 없을 때(`EXPO_PUBLIC_API_MOCK=1`) 쓰는 개발 전용 대역.
 * docs/backend-contract/app-migration-server-login.md 를 따르므로 실제 클라이언트 코드 경로가 그대로 동작한다.
 * 모든 값은 더미이며, `wrong` 외의 비밀번호는 모두 허용한다.
 *
 * 시나리오(ID 입력):
 *   1234       ID 1234 + 비밀번호 1234 -> 바로 로그인(등록된 기기, 코드 없음)
 *   merchant   타입 1, 등록된 기기 -> 바로 로그인
 *   kakao      타입 1, 새 기기 -> KAKAO / SMS / EMAIL 선택(KAKAO "최근 사용") 후 코드
 *   phoneonly  타입 1, 새 기기, 이메일 없음 -> KAKAO / SMS만
 *   emailonly  타입 1, 새 기기, 휴대폰 없음 -> 받을 이메일 확인 후 코드
 *   nocontact  타입 1, 새 기기, 연락처 없음 -> 빈 channels: "등록된 연락처가 없어요"
 *   changed    타입 1, 다른 기기 -> 기기 변경 안내, 방법 선택 후 코드
 *   otherdevice 타입 1, 이 기기가 다른 계정에 등록 -> 기기 변경 안내("현재 등록된 아이디" = 다른 계정, 아이디 없음), 방법 선택 후 코드
 *   totp       타입 0(인증 앱), 등록된 기기 -> 코드 입력(타입 0은 항상 코드 필요)
 *   totpnew    타입 0, 새 기기 -> 기기 안내 후 코드
 *   bio        타입 1, 등록된 기기, 매 로그인 2단계 -> 생체 등록 전에는 인증번호, 등록 뒤에는 생체 확인(실패·취소 시 인증번호).
 *              로그인 5분 뒤 생체를 켜면 본인 확인(step-up, `step-up-api.mock.ts`)을 먼저 거친다.
 *   lockotp    타입 1 -> 코드 5회 오류: 400 ACCOUNT_LOCKED(관리자가 해제할 때까지, 재시도 불가). 인증 시트가 닫히고
 *              로그인 화면 위에 잠김 안내. 이후 로그인·발송·검증 모두 ACCOUNT_LOCKED(앱을 다시 시작하면 풀림)
 *   locked     -> 로그인 시 400 ACCOUNT_LOCKED
 *   suspended  -> 400 ACCOUNT_SUSPENDED(비밀번호가 맞은 뒤)   suspotp -> 코드 단계에서 400 ACCOUNT_SUSPENDED
 *   temp       -> 200 PASSWORD_CHANGE_REQUIRED(임시비밀번호, 바로)   tempotp -> 코드 통과 후 임시비밀번호 변경
 *   expired    -> 200 PASSWORD_CHANGE_REQUIRED(reason PASSWORD_EXPIRED, 90일 만료 문구)
 *   update     -> 403 UPDATE_REQUIRED     insecure -> 400 DEVICE_INSECURE     idle -> 로그인 후 6초 뒤 401
 *   lifetime   -> 로그인 후 6초 뒤 401 TOKEN_EXPIRED(절대 수명 12시간 만료 안내)
 *   blocked    -> 400 UNSUPPORTED_LOGIN_TYPE      maint -> 503 MAINTENANCE(기간 포함)
 *   notallowed -> 400 LOGIN_NOT_ALLOWED(비밀번호는 맞지만 계정 상태가 사용 중이 아님)
 *   offline    -> 연결 실패(NETWORK_ERROR): 로그인 화면의 오류 토스트(`error:NETWORK_ERROR`) 확인용
 * 코드: 000000 = 정상, 999999 = 만료, 그 외 = 오류(남은 횟수를 오류에 담음;
 * 5회 오류 시 서버처럼 계정이 영구 잠금).
 */
const LATENCY_MS = 450;
const MAX_ATTEMPTS = 5;
/**
 * 로그인 완료 시 서버가 본문 `accessToken`으로 주는 토큰의 대역. mock은 HTTP 계층 위(`AuthApi`)에서 동작하므로
 * 실제 경로(`apiTokenJson`의 `adoptIssuedToken`) 대신 바로 메모리에 넣는다.
 */
const MOCK_TOKEN = 'mock-access-token';
const EXPIRES_IN_SECONDS = 180;
const RESEND_AFTER_SECONDS = 15;

type MockAccount = { userType: UserType; loginType: 0 | 1; deviceState: DeviceState };

const ACCOUNTS: Record<string, MockAccount> = {
  kakao: { userType: UserType.Mid, loginType: 1, deviceState: 'NONE' },
  changed: { userType: UserType.L3Vid, loginType: 1, deviceState: 'CHANGED' },
  otherdevice: { userType: UserType.Mid, loginType: 1, deviceState: 'CHANGED' },
  totp: { userType: UserType.L1Vid, loginType: 0, deviceState: 'MATCH' },
  totpnew: { userType: UserType.Vgrp, loginType: 0, deviceState: 'NONE' },
  phoneonly: { userType: UserType.Mid, loginType: 1, deviceState: 'NONE' },
  emailonly: { userType: UserType.Mid, loginType: 1, deviceState: 'NONE' },
  nocontact: { userType: UserType.Mid, loginType: 1, deviceState: 'NONE' },
  lockotp: { userType: UserType.Mid, loginType: 1, deviceState: 'MATCH' },
  bio: { userType: UserType.Mid, loginType: 1, deviceState: 'MATCH' },
  suspotp: { userType: UserType.Mid, loginType: 1, deviceState: 'NONE' },
  tempotp: { userType: UserType.Mid, loginType: 1, deviceState: 'NONE' },
};

/**
 * 로그인 완료 본문(`step: SUCCESS`)의 대역. 실제 응답과 같은 `completeLogin`을 거쳐 토큰을 적용하고, 본문에 `deviceSecret`이
 * 있으면 저장한다. 메시지 코드 계정(`loginType` 1)만 생체 로그인 대상이다. 등록 여부는 생체 mock이 기억한다.
 */
const loginSuccess = (userType: UserType, loginType: 0 | 1 = 1, extra: Partial<ServerLoginSuccess> = {}): Promise<Authenticated> =>
  completeLogin(
    {
      step: 'SUCCESS',
      userType,
      accessToken: MOCK_TOKEN,
      loginType,
      biometricEnrolled: loginType === 1 && isMockBiometricEnrolled(),
      biometricKeyId: loginType === 1 ? mockBiometricKeyIdPrefix() : undefined,
      ...extra,
    },
    setAccessToken,
  );

type MockChallenge = { userId: string; account: MockAccount; attempts: number };
const challenges = new Map<string, MockChallenge>();
const wrongInARow = new Map<string, number>();
/** 잠긴 시각(ISO). 있으면 그 계정은 잠김. */
const lockedAtOf = new Map<string, string>();

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS));

/** 실제 클라이언트처럼 호출자가 중단한 요청은 결과(토큰 적용 포함)를 남기지 않는다. */
function assertNotAborted(signal: AbortSignal | undefined) {
  if (signal?.aborted) throw new Error('Aborted');
}
const invalidCredentials = (remainingAttempts?: number) =>
  new ApiError({ status: 401, code: 'INVALID_CREDENTIALS', extras: remainingAttempts === undefined ? {} : { remainingAttempts } });

/** 코드 오류가 5회 쌓여 잠긴 계정: 서버처럼 로그인·발송·검증 모두 400 `ACCOUNT_LOCKED`(mock은 앱을 다시 시작하면 풀림). */
function assertNotLocked(userId: string) {
  const lockedAt = lockedAtOf.get(userId);
  if (lockedAt) throw new ApiError({ status: 400, code: 'ACCOUNT_LOCKED', extras: { userIdMasked: maskUserId(userId), lockedAt } });
}

function challengeOf(token: string): MockChallenge {
  const found = challenges.get(token);
  if (!found) throw new ApiError({ status: 401, code: 'CHALLENGE_EXPIRED' });
  return found;
}

export const mockAuthApi: AuthApi = {
  async login({ userId, password }) {
    await wait();
    if (password === 'wrong') throw invalidCredentials(3);

    const id = userId.trim().toLowerCase();

    // 개발용 단축: 1234 / 1234 는 바로 메인(탭) 화면으로 이동한다.
    if (id === '1234') {
      if (password !== '1234') throw invalidCredentials();
      return loginSuccess(UserType.Mid);
    }

    switch (id) {
      case 'locked':
        throw new ApiError({ status: 400, code: 'ACCOUNT_LOCKED', extras: { userIdMasked: 'loc**ed', lockedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString() } });
      case 'suspended':
        throw new ApiError({ status: 400, code: 'ACCOUNT_SUSPENDED' });
      case 'temp':
        return { status: 'TEMP_PASSWORD_REQUIRED', challengeToken: `mock-temp-${Date.now()}` };
      case 'expired':
        return { status: 'TEMP_PASSWORD_REQUIRED', reason: 'PASSWORD_EXPIRED', challengeToken: `mock-temp-${Date.now()}` };
      case 'update':
        throw new ApiError({ status: 403, code: 'UPDATE_REQUIRED', extras: { minAppVersion: '1.1.0' } });
      case 'insecure':
        throw new ApiError({ status: 400, code: 'DEVICE_INSECURE' });
      case 'idle':
      case 'lifetime': {
        // 로그인 후 몇 초 뒤 서버가 세션을 끊어(유휴 타임아웃 또는 절대 수명) 로그아웃 안내를 확인할 수 있게 한다.
        // 그사이 로그아웃했으면(세션 세대가 바뀜) 다음 세션을 끊지 않는다: 실제 401도 요청 시점의 세대가 같을 때만 처리된다.
        const result = await loginSuccess(UserType.Mid);
        const generation = getSessionGeneration();
        setTimeout(() => {
          if (getSessionGeneration() === generation) notifyUnauthorized(id === 'idle' ? 'SESSION_EXPIRED' : 'TOKEN_EXPIRED');
        }, 6000);
        return result;
      }
      case 'blocked':
        throw new ApiError({ status: 400, code: 'UNSUPPORTED_LOGIN_TYPE' });
      case 'notallowed':
        throw new ApiError({ status: 400, code: 'LOGIN_NOT_ALLOWED' });
      case 'offline':
        throw new ApiError({ status: 0, code: 'NETWORK_ERROR' });
      case 'maint': {
        const start = new Date(Date.now() - 30 * 60 * 1000);
        const end = new Date(Date.now() + 90 * 60 * 1000);
        throw new ApiError({
          status: 503,
          code: 'MAINTENANCE',
          extras: { startedAt: start.toISOString(), endsAt: end.toISOString(), retryAfterSeconds: 5400 },
        });
      }
      case 'merchant':
        return loginSuccess(UserType.Mid);
    }

    const account = ACCOUNTS[id];
    if (!account) throw invalidCredentials();
    assertNotLocked(id);

    // 등록된 기기의 메시지 코드 계정은 코드가 필요 없다(서버가 결정하며 mock은 이를 따른다).
    if (account.loginType === 1 && account.deviceState === 'MATCH' && id !== 'lockotp' && id !== 'bio') {
      return loginSuccess(account.userType, account.loginType);
    }

    const challengeToken = `mock-challenge-${Date.now()}-${challenges.size}`;
    challenges.set(challengeToken, { userId: id, account, attempts: 0 });
    // 서버처럼 비어 있지 않은 연락처 컬럼만 채널로 내려준다(더미 마스킹 값).
    const phone: ChallengeOption[] = [
      { method: 'KAKAO', destination: '010-****-0000' },
      { method: 'SMS', destination: '010-****-0000' },
    ];
    const email: ChallengeOption[] = [{ method: 'EMAIL', destination: 'te****@example.com' }];
    const methods: ChallengeOption[] =
      account.loginType === 0
        ? [{ method: 'TOTP' }]
        : id === 'phoneonly'
          ? phone
          : id === 'emailonly'
            ? email
            : id === 'nocontact'
              ? []
              : [...phone, ...email];
    const result: LoginApiResult = {
      status: 'CHALLENGE_REQUIRED',
      loginType: account.loginType,
      deviceState: account.deviceState,
      // 서버(96fb6d4)처럼 다른 계정 소유 기기면 그 계정 아이디를 주지 않는다.
      ...(id === 'otherdevice' ? { deviceRegisteredToOtherAccount: true } : account.deviceState === 'CHANGED' ? { registeredUserIdMasked: 'mer*****01' } : {}),
      methods,
      ...(id === 'kakao' ? { recentMethod: 'KAKAO' as const } : {}),
      ...(id === 'bio' && isMockBiometricEnrolled() ? { biometric: mockBiometricChallenge('LOGIN') } : {}),
      challengeToken,
    };
    return result;
  },

  async sendCode({ challengeToken, channel, signal }) {
    await wait();
    assertNotAborted(signal);
    const challenge = challengeOf(challengeToken);
    assertNotLocked(challenge.userId);
    if (challenge.account.loginType === 0 || channel === 'TOTP') throw new ApiError({ status: 400, code: 'OTP_CHANNEL_INVALID' });
    if (challenge.userId === 'nocontact') throw new ApiError({ status: 400, code: 'OTP_CHANNEL_INVALID' });
    const destination = channel === 'EMAIL' ? 'te****@example.com' : '010-****-0000';
    return { expiresInSeconds: EXPIRES_IN_SECONDS, resendAfterSeconds: RESEND_AFTER_SECONDS, destination };
  },

  async verifyCode({ challengeToken, code, signal }) {
    await wait();
    assertNotAborted(signal);
    const challenge = challengeOf(challengeToken);
    assertNotLocked(challenge.userId);

    if (code === '999999') throw new ApiError({ status: 401, code: 'OTP_EXPIRED' });
    if (code !== '000000') {
      challenge.attempts += 1;
      const inARow = (wrongInARow.get(challenge.userId) ?? 0) + 1;
      wrongInARow.set(challenge.userId, inARow);
      if (inARow >= MAX_ATTEMPTS) {
        lockedAtOf.set(challenge.userId, new Date().toISOString());
        assertNotLocked(challenge.userId);
      }
      throw new ApiError({
        status: 401,
        code: 'OTP_INVALID',
        extras: { remainingAttempts: MAX_ATTEMPTS - inARow },
      });
    }

    wrongInARow.set(challenge.userId, 0);
    if (challenge.userId === 'suspotp') throw new ApiError({ status: 400, code: 'ACCOUNT_SUSPENDED' });
    if (challenge.userId === 'tempotp') {
      challenges.delete(challengeToken);
      return { status: 'TEMP_PASSWORD_REQUIRED', challengeToken: `mock-temp-${Date.now()}` };
    }
    challenges.delete(challengeToken);
    // 서버처럼 인증번호를 통과할 때마다 새 기기 비밀키를 준다(회전). 명백한 더미 값이다.
    return loginSuccess(challenge.account.userType, challenge.account.loginType, { deviceSecret: mockDeviceSecret() });
  },

  /** 서버처럼 항상 성공한다(멱등). 지연은 로그아웃 확인 후 화면이 서버 응답을 기다리는 동안의 모습 확인용. */
  async logout({ signal }) {
    await wait();
    assertNotAborted(signal);
  },
};
