// 로그인 도중 화면을 떠난 뒤 늦게 온 응답은 세션을 만들지 않는다: 임시비밀번호 변경(`temp-password-vault`), 인증번호 검증(`challenge-vault`).
// `fetch`만 가짜로 바꿔 실제 API 클라이언트(`apiTokenJson`의 중단 처리)까지 함께 검사한다.
import { authApi } from '@/features/auth/login/api/auth-api';
import { clearChallengeToken, holdChallengeToken, requestWithChallenge } from '@/features/auth/login/model/challenge-vault';
import { changeTempPassword } from '@/features/auth/password/api/password-api';
import { clearTempPasswordToken, getTempPasswordToken, holdTempPasswordToken, requestWithTempPassword } from '@/features/auth/password/model/temp-password-vault';
import { isChallengeCancelled } from '@/features/auth/shared/model/challenge-holder';
import { getAccessToken, setAccessToken } from '@/shared/api/session-token';

jest.mock('@/shared/observability/sentry', () => ({ reportApiFailure: jest.fn(), reportApiSuccess: jest.fn() }));
jest.mock('@/shared/observability/analytics', () => ({ identifyAnalyticsUser: jest.fn() }));
jest.mock('@/shared/i18n', () => ({ getCurrentLanguage: () => 'ko' }));
jest.mock('@/features/auth/session/model/device-secret', () => ({ saveDeviceSecret: jest.fn() }));

const success = () => Response.json({ step: 'SUCCESS', accessToken: 'dummy-new-token', userType: 1, loginType: 1 });

let respond: (response: Response) => void;
let sent: RequestInit | undefined;

beforeEach(() => {
  setAccessToken(null);
  // 중단 신호를 무시하는 가짜: 응답이 이미 도착한 경우(중단이 늦은 경우)까지 검사한다.
  globalThis.fetch = jest.fn((_url, init) => {
    sent = init;
    return new Promise<Response>((resolve) => {
      respond = resolve;
    });
  });
});
afterEach(() => {
  clearTempPasswordToken();
  clearChallengeToken();
  jest.useRealTimers();
});

const changeTemp = () =>
  requestWithTempPassword((challengeToken, signal) => changeTempPassword({ currentPassword: 'dummy-old', newPassword: 'dummy-new', challengeToken, signal }));
const verifyOtp = () => requestWithChallenge((challengeToken, signal) => authApi.verifyCode({ challengeToken, channel: 'SMS', code: '000000', signal }));

const FLOWS = [
  { name: '임시비밀번호 변경', hold: () => holdTempPasswordToken('dummy-challenge'), leave: clearTempPasswordToken, start: changeTemp },
  { name: '인증번호 검증', hold: () => holdChallengeToken('dummy-challenge'), leave: clearChallengeToken, start: verifyOtp },
];

describe.each(FLOWS)('$name', ({ hold, leave, start }) => {
  test('화면에 있으면 응답의 토큰으로 로그인한다', async () => {
    hold();
    const result = start();
    respond(success());
    await expect(result).resolves.toMatchObject({ status: 'AUTHENTICATED' });
    expect(getAccessToken()).toBe('dummy-new-token');
  });

  test('떠나면 요청을 중단하고, 늦은 성공은 그사이 로그인한 다른 계정의 토큰을 바꾸지 않는다', async () => {
    hold();
    const result = start().catch((error: unknown) => error);
    leave();
    expect(sent?.signal?.aborted).toBe(true);
    setAccessToken('dummy-other-account');
    respond(success());
    expect(isChallengeCancelled(await result)).toBe(true);
    expect(getAccessToken()).toBe('dummy-other-account');
  });

  test('떠난 뒤의 실패도 취소로만 알린다(오류 토스트 없음)', async () => {
    hold();
    const result = start().catch((error: unknown) => error);
    leave();
    respond(Response.json({ code: 'MAINTENANCE' }, { status: 503 }));
    expect(isChallengeCancelled(await result)).toBe(true);
  });

  test('토큰이 5분 만료된 뒤 떠나도 진행 중인 요청을 중단한다', async () => {
    jest.useFakeTimers();
    hold();
    const result = start().catch((error: unknown) => error);
    jest.advanceTimersByTime(5 * 60 * 1000);
    leave();
    respond(success());
    expect(isChallengeCancelled(await result)).toBe(true);
    expect(getAccessToken()).toBeNull();
  });
});

test('변경 요청 본문에 토큰과 비밀번호만 싣고, 새로 보관하면 이전 요청은 취소된다', async () => {
  holdTempPasswordToken('dummy-challenge');
  const result = changeTemp().catch((error: unknown) => error);
  expect(JSON.parse(String(sent?.body))).toEqual({ currentPassword: 'dummy-old', newPassword: 'dummy-new', challengeToken: 'dummy-challenge' });
  holdTempPasswordToken('dummy-next');
  respond(success());
  expect(isChallengeCancelled(await result)).toBe(true);
  expect(getTempPasswordToken()).toBe('dummy-next');
  expect(getAccessToken()).toBeNull();
});
