import { ApiError } from '@/shared/api/errors';

/** 서버의 `challengeToken` 유효 시간(5분). */
const MAX_HOLD_MS = 5 * 60 * 1000;

/** 요청 도중 그 challenge가 폐기됨(사용자가 화면을 떠나는 등). 화면에 알리지 않는 신호이며 오류 표시 대상이 아니다. */
class ChallengeCancelledError extends Error {
  constructor() {
    super('CHALLENGE_CANCELLED');
    this.name = 'ChallengeCancelledError';
  }
}

export const isChallengeCancelled = (error: unknown): error is ChallengeCancelledError => error instanceof ChallengeCancelledError;

/**
 * 로그인 도중의 `challengeToken` 하나를 메모리에만 보관하고, 그 토큰으로 보낸 요청의 취소를 함께 맡는다
 * (인증 시트 `challenge-vault`, 임시비밀번호 변경 `temp-password-vault`가 각각 하나씩 만든다).
 * 토큰을 보관할 때마다 `AbortController`를 새로 두고, `clear`는 진행 중인 요청을 중단하고 이미 응답이 온 요청의 결과도 버리게 한다.
 * 그래서 사용자가 떠난 뒤 늦게 온 `SUCCESS`가 토큰을 적용하거나 로그인을 완료하지 못한다.
 */
export function createChallengeHolder() {
  let token: string | null = null;
  let controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  /**
   * 토큰만 버린다. 5분 상한 만료에 쓴다: 사용자는 아직 화면에 있으므로 진행 중인 요청의 결과는 서버 판단을 따른다.
   * `controller`는 남겨 두어 그 뒤에 화면을 떠나도 요청이 중단된다.
   */
  function dropToken() {
    token = null;
    clearTimeout(timer);
  }

  /** 흐름을 끝낸다(취소·로그아웃·새 로그인·완료): 토큰을 버리고 이 challenge로 시작한 요청을 중단한다. */
  function clear() {
    dropToken();
    controller.abort();
  }

  function hold(next: string) {
    clear();
    token = next;
    controller = new AbortController();
    timer = setTimeout(dropToken, MAX_HOLD_MS);
  }

  /**
   * 지금 보관 중인 challenge로 요청한다. `signal`은 요청(과 토큰 적용, `apiTokenJson`)에 넘긴다.
   * 요청 도중 challenge가 폐기되면 성공·실패와 무관하게 결과를 버리고 `ChallengeCancelledError`를 던진다.
   * 토큰이 이미 없으면(만료·폐기) `CHALLENGE_EXPIRED`: 호출자는 로그인 화면으로 돌려보낸다.
   */
  async function request<T>(send: (challengeToken: string, signal: AbortSignal) => Promise<T>): Promise<T> {
    if (token === null) throw new ApiError({ status: 0, code: 'CHALLENGE_EXPIRED' });
    const { signal } = controller;
    let result: T;
    try {
      result = await send(token, signal);
    } catch (error) {
      throw signal.aborted ? new ChallengeCancelledError() : error;
    }
    if (signal.aborted) throw new ChallengeCancelledError();
    return result;
  }

  return { hold, clear, request, getToken: () => token };
}
