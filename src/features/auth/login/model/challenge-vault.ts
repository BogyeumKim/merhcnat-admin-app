import { ApiError } from '@/shared/api/errors';

/**
 * 서버의 `challengeToken`을 비밀번호 단계부터 일회용 코드 단계 종료까지 메모리에만 보관한다.
 * 코드 호출(`otp/send`, `otp/verify`)은 비밀번호 대신 이 토큰을 보낸다: 수명이 짧고(5분), 용도가 하나이며,
 * 사용자와 기기에 묶여 있고, 서버가 시도 횟수를 센다. 비밀번호 자체는 보관하지 않으며
 * 로그인 mutation의 variables에만 존재한다(`gcTime: 0`, 호출 후 reset).
 * 안전장치: 저장·로깅 금지, React state나 쿼리 캐시에 두지 않음(mutation이 호출 시점에 여기서 읽음);
 * 성공, 취소, 로그아웃, 새 로그인, `MAX_HOLD_MS` 경과 시 폐기. 일반 모듈 변수이며
 * 렌더링에 쓰이지 않는다.
 *
 * 흐름 취소: challenge마다 `AbortController`를 하나 둔다. 폐기(`clearChallengeToken`: 시트 닫힘·로그아웃·새 로그인·로그인 완료)는
 * 진행 중인 코드 요청을 중단하고, 이미 응답이 온 요청의 결과도 버리게 한다(`requestWithChallenge`). 그래서 사용자가 시트를 닫은 뒤
 * 늦게 온 `SUCCESS`가 토큰을 적용하거나 로그인을 완료하지 못한다.
 */
const MAX_HOLD_MS = 5 * 60 * 1000;

type Held = { token: string; controller: AbortController };

let held: Held | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

/** 토큰만 버린다. 5분 상한 만료에 쓴다: 사용자는 아직 시트에 있으므로 진행 중인 요청의 결과는 서버 판단을 따른다. */
function dropToken() {
  held = null;
  if (timer) clearTimeout(timer);
  timer = null;
}

/** 흐름을 끝낸다(취소·로그아웃·새 로그인·완료): 토큰을 버리고 이 challenge로 시작한 요청을 중단한다. */
export function clearChallengeToken() {
  const controller = held?.controller;
  dropToken();
  controller?.abort();
}

export function holdChallengeToken(token: string) {
  clearChallengeToken();
  held = { token, controller: new AbortController() };
  timer = setTimeout(dropToken, MAX_HOLD_MS);
}

/** 요청 도중 그 challenge가 폐기됨(사용자가 시트를 닫는 등). 화면에 알리지 않는 신호이며 오류 표시 대상이 아니다. */
export class ChallengeCancelledError extends Error {
  constructor() {
    super('CHALLENGE_CANCELLED');
    this.name = 'ChallengeCancelledError';
  }
}

export const isChallengeCancelled = (error: unknown): error is ChallengeCancelledError => error instanceof ChallengeCancelledError;

/**
 * 지금 보관 중인 challenge로 요청한다. `signal`은 요청(과 토큰 적용, `apiTokenJson`)에 넘긴다.
 * 요청 도중 challenge가 폐기되면 성공·실패와 무관하게 결과를 버리고 `ChallengeCancelledError`를 던진다.
 * 토큰이 이미 없으면(만료·폐기) `CHALLENGE_EXPIRED`: 호출자는 로그인 화면으로 돌려보낸다.
 */
export async function requestWithChallenge<T>(request: (challengeToken: string, signal: AbortSignal) => Promise<T>): Promise<T> {
  const current = held;
  if (!current) throw new ApiError({ status: 0, code: 'CHALLENGE_EXPIRED' });
  const { signal } = current.controller;
  let result: T;
  try {
    result = await request(current.token, signal);
  } catch (error) {
    throw signal.aborted ? new ChallengeCancelledError() : error;
  }
  if (signal.aborted) throw new ChallengeCancelledError();
  return result;
}
