/**
 * 날짜 계산(가져오는 모듈 없음: `scripts/check-dates.mjs`가 Node로 바로 불러 경계 날짜를 확인한다). 홈·공지(오늘 하루 보지 않기)가 같이 쓴다.
 * 기기 시간대 기준 ISO 날짜(YYYY-MM-DD).
 */
export function todayIsoDate(now = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
