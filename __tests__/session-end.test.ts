// 401 코드 → 로그인 화면 로그아웃 안내 이유(`session-end-reason.ts` `sessionEndReasonOf`, 2026-12-20).
import { sessionEndReasonOf } from '@/features/auth/session/model/session-end-reason';
import { toErrorCode } from '@/shared/api/errors';

test.each([
  ['TOKEN_EXPIRED', 'maxLifetime'],
  ['UNAUTHORIZED', 'expired'],
  ['SESSION_EXPIRED', 'expired'],
  ['SESSION_REPLACED', 'replaced'],
  ['SOMETHING_NEW', 'expired'],
])('서버 401 %s → %s', (serverCode, reason) => {
  expect(sessionEndReasonOf(toErrorCode(serverCode))).toBe(reason);
});
