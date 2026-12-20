import type { ErrorCode } from '@/shared/api/errors';

/**
 * 세션이 끝난 이유(로그인 화면 안내 문구를 고른다). `replaced`: 다른 로그인이 이 세션을 대체(`SESSION_REPLACED`),
 * `expired`: 유휴 만료·세션 삭제·유효하지 않은 토큰, `maxLifetime`: 토큰 절대 수명(12시간)이 지남(`TOKEN_EXPIRED`), `notAllowed`: 로그인 중 요청이 400 `LOGIN_NOT_ALLOWED`(계정 상태가 사용 중이 아님)를 받아
 * 앱이 로그아웃함(지금은 설정 > 비밀번호 변경뿐, `use-change-password`).
 */
export type SessionEndReason = 'replaced' | 'expired' | 'maxLifetime' | 'notAllowed';

/** 401 코드 → 세션 종료 이유. `UNAUTHORIZED`(→ `SESSION_EXPIRED`), `SESSION_EXPIRED`, 알 수 없는 401은 모두 일반 만료 안내다. */
export function sessionEndReasonOf(code: ErrorCode): SessionEndReason {
  if (code === 'SESSION_REPLACED') return 'replaced';
  if (code === 'TOKEN_EXPIRED') return 'maxLifetime';
  return 'expired';
}
