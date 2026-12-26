import { registerSignOutHandler } from '@/features/auth';
import { getAccessToken, subscribeAccessToken } from '@/shared/api/session-token';
import type { ScopePath } from '@/shared/ui/web-screen';

/**
 * 웹 탭끼리 공유하는 가맹점 범위(`scope.select` → `scope`). 메모리에만 둔다: 저장하지 않고, 주소·로그에 넣지 않으며,
 * 앱을 다시 실행하면 기억하지 않는다(사용자 결정 2026-11-29). 구독자(열린 탭 WebView)가 화면에 그리지 않으므로 zustand 대신
 * 같은 폴더의 `open-web-tab`처럼 모듈 변수 + 리스너로 둔다.
 */
let current: ScopePath | null = null;
const listeners = new Set<(path: ScopePath) => void>();

/** 지금 범위. 아직 고르지 않았으면 `null`(그때는 웹에 보내지 않는다). */
export const getScope = (): ScopePath | null => current;

/** 웹이 고른 범위(스키마 검증을 통과한 값)를 기억하고 열린 모든 탭에 알린다(보낸 탭 포함). */
export function selectScope(path: ScopePath) {
  // 로그아웃 직후 WebView가 내려가기 전에 온 메시지로 범위가 되살아나지 않게 한다.
  if (getAccessToken() === null) return;
  current = path;
  listeners.forEach((listener) => listener(path));
}

/** 고른 범위가 있으면 계정 전체로 되돌린다. */
export function resetScope() {
  if (current !== null) selectScope('all');
}

export function subscribeScope(listener: (path: ScopePath) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function clearScope() {
  current = null;
}

// 로그아웃(사용자·서버 세션 종료·차단 모두 `signOutLocally`)과 토큰이 사라진 순간(`auth.cleared`) 범위를 버린다.
// 다음 로그인(다른 계정일 수 있다)에 이전 범위가 남지 않게 한다.
registerSignOutHandler(clearScope);
subscribeAccessToken((token) => {
  if (token === null) clearScope();
});
