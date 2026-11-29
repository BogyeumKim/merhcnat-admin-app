/**
 * 서버 세션을 마지막으로 쓴 시각(epoch ms, 메모리). 서버는 토큰을 실은 요청마다 유휴 TTL(15분, `SESSION_IDLE_MINUTES`)을 늘리므로
 * 앱의 API 성공과 WebView 웹의 API 성공(브리지 `session.activity`)을 모두 여기에 기록한다.
 * 포그라운드 복귀 시 유휴 판단(`docs/architecture/auth-jwt.md` "앱 백그라운드")은 아직 구현 전이라 읽는 곳은 없다(`docs/pending-decisions.md`).
 */
let lastActivityAt = 0;

/** 활동 시각을 기록한다. 미래 시각(웹 시계 오차)은 지금으로 자르고, 이전 값보다 오래된 시각은 무시한다. */
export function markSessionActivity(at: number = Date.now()) {
  const clamped = Math.min(at, Date.now());
  if (clamped > lastActivityAt) lastActivityAt = clamped;
}

/** 마지막 활동 시각(epoch ms). 로그인 후 아직 활동이 없으면 0. */
export const getLastSessionActivity = () => lastActivityAt;
