/**
 * 날짜 계산(경계 날짜 검사 `__tests__/dates.test.ts`). 홈·공지(오늘 하루 보지 않기)가 같이 쓴다.
 * 기기 시간대 기준 ISO 날짜(YYYY-MM-DD).
 */
export function todayIsoDate(now = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
