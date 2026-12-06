/**
 * 날짜 계산(가져오는 모듈 없음: `scripts/check-dates.mjs`가 Node로 바로 불러 경계 날짜를 확인한다).
 * 기기 시간대 기준 ISO 날짜(YYYY-MM-DD).
 */
export function todayIsoDate(now = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** 기준 시각이 속한 주(월요일 시작)의 월–금 ISO 날짜. */
export function businessDaysOfWeek(asOf: number): string[] {
  const monday = new Date(asOf);
  // getDay(): 일 0 … 토 6. 월요일까지 거슬러 간다(일요일은 지난 월요일).
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 5 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return todayIsoDate(date);
  });
}
