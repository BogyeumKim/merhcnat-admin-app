/**
 * 서버 세션을 마지막으로 쓴 시각(메모리). 서버는 토큰을 실은 요청마다 유휴 TTL(15분, `SESSION_IDLE_MINUTES`)을 늘리므로
 * 앱의 API 성공과 WebView 웹의 API 성공(브리지 `session.activity`)을 모두 여기에 기록한다.
 * 포그라운드 복귀 시 유휴 로그아웃(`features/auth/session/model/app-foreground.ts`)이 읽는다.
 *
 * 벽시계(`Date.now`)와 단조 시계(`performance.now`)를 함께 기록한다. 사용자가 기기 시계를 되돌려도 단조 시계는 줄지 않고,
 * 단조 시계가 기기 잠자기 동안 멈춰도 벽시계는 흐른다. 경과 시간은 둘 중 큰 값으로 본다(애매하면 로그아웃 쪽으로).
 */
let lastWallAt = 0;
let lastMonoAt = Number.NEGATIVE_INFINITY;

/**
 * 활동 시각을 기록한다. `at`은 웹이 보낸 벽시계 시각이다: 미래 시각(시계 오차)은 지금으로 자르고,
 * 이미 기록한 활동보다 오래된 시각은 무시한다(순서는 단조 시계로 비교해 벽시계 변경에 흔들리지 않는다).
 */
export function markSessionActivity(at: number = Date.now()) {
  const now = Date.now();
  const age = Math.max(0, now - at);
  const monoAt = performance.now() - age;
  if (monoAt <= lastMonoAt) return;
  lastMonoAt = monoAt;
  lastWallAt = now - age;
}

/** 로그인 완료 시 호출: 로그인 요청 자체가 서버 세션을 시작했으므로 지금을 마지막 활동으로 둔다(이전 세션 값을 버림). */
export function resetSessionActivity() {
  lastWallAt = Date.now();
  lastMonoAt = performance.now();
}

/** 마지막 활동 이후 지난 시간(ms). 벽시계·단조 시계 중 큰 값. 기록이 없으면 `Infinity`. */
export function sessionIdleMillis() {
  return Math.max(Date.now() - lastWallAt, performance.now() - lastMonoAt);
}
