import type { SettlementDay } from './dashboard-preview';

/** 이번 주 정산 행의 상태(`SettlementWeekCard`). 가져오는 값 모듈이 없어 `scripts/check-dates.mjs`가 Node로 바로 불러 확인한다. */
export type SettlementStatus = 'done' | 'paidToday' | 'dueToday' | 'upcoming' | 'none';

/**
 * 상태는 입금 확인 여부(`paid`)와 날짜로 정한다. 오늘 건은 확인 전 "오늘 입금 예정", 확인 뒤 "오늘 입금 완료"
 * (날짜만으로 "오늘 입금"이라 하면 아직 들어오지 않은 돈을 들어온 것처럼 읽힌다. 국내 금융 앱 관행, 웹과 같은 기준, 2026-12-04).
 */
export function statusOf(day: SettlementDay, today: string): SettlementStatus {
  if (day.amount == null) return 'none';
  if (day.date === today) return day.paid ? 'paidToday' : 'dueToday';
  return day.paid ? 'done' : 'upcoming';
}
