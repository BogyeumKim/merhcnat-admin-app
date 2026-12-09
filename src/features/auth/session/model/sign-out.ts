import { getSessionGeneration } from '@/shared/api/session-token';

import { signOutLocally } from './session-store';
import { authApi } from '../../login/api/auth-api';

/**
 * 서버 로그아웃을 기다리는 최대 시간. 로그아웃은 결과와 무관하게 진행되므로 서버가 느리거나 연결이 없을 때
 * 화면이 멈춰 있지 않게 공용 요청 타임아웃(10초)보다 훨씬 짧게 끊는다. 정상 응답은 수백 ms 안에 온다.
 */
const SERVER_LOGOUT_TIMEOUT_MS = 3_000;

let pending: Promise<void> | null = null;

/**
 * 사용자가 확인한 로그아웃(전체메뉴): 서버 세션을 지우고(`POST /api/auth/logout`) 결과와 무관하게 로컬 로그아웃한다.
 * - 서버 응답의 어떤 실패(네트워크·타임아웃·503 `MAINTENANCE`/`SESSION_STORE_UNAVAILABLE`·403 `UPDATE_REQUIRED`·401)도
 *   토스트·차단 화면·세션 종료 안내로 이어지지 않는다: mutation이 아니라 `MutationCache`/`QueryCache` 전역 경로를 타지 않고,
 *   401은 `endSessionOnUnauthorized: false`로 막고, 여기서 삼킨다. 점검·업데이트는 다음 로그인 시도가 다시 받아 화면을 띄운다.
 * - 기다리는 동안 다른 경로가 이미 로그아웃했으면(서버 401로 세션 종료 안내 등, 세션 세대가 바뀜) 그 상태를 덮어쓰지 않는다.
 * - 진행 중에 다시 부르면 같은 작업을 돌려준다(연타·중복 확인으로 요청이 두 번 가지 않음).
 * 서버가 끝낸 세션(401)·차단 오류·잠김의 강제 로그아웃은 이 함수가 아니라 `signOutLocally`를 쓴다(서버 호출 없음).
 */
export function signOut(): Promise<void> {
  pending ??= (async () => {
    const generation = getSessionGeneration();
    try {
      await authApi.logout({ signal: AbortSignal.timeout(SERVER_LOGOUT_TIMEOUT_MS) });
    } catch {
      // 의도적으로 무시: 사용자는 어차피 로그아웃한다. 서버 세션이 남으면 유휴 만료(15분)·다음 로그인이 대체한다.
    }
    if (generation === getSessionGeneration()) signOutLocally();
  })().finally(() => {
    pending = null;
  });
  return pending;
}
