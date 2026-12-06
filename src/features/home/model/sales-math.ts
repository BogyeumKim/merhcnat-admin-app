import type { HomeSummary } from './schemas';

/**
 * 매출을 앞선 같은 기간(지난달 같은 날까지, 어제 같은 시각까지)과 비교한 증감률(정수 %). 비교 값이 없거나 0이면 `null`(문구 생략).
 * 1% 미만 차이는 `same`("비슷해요")으로 본다.
 */
export function compareSales(current: number, previous: number | null | undefined) {
  if (previous == null || previous <= 0) return null;
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return { direction: 'same', percent: 0 } as const;
  return percent > 0 ? ({ direction: 'up', percent } as const) : ({ direction: 'down', percent: -percent } as const);
}

/**
 * 아직 결제를 한 번도 받지 않은 가맹점(개통 직후 등): 오늘·이번 달 매출이 0이고 최근 7일에도 매출이 없다.
 * 이때 홈은 첫 결제 안내 카드(`FirstSaleCard`, 다음 행동)를 보인다. 계정 유형이 아니라 수치로만 정한다.
 */
export function awaitsFirstSale(summary: HomeSummary) {
  const weekHasSales = summary.weeklySales?.some((day) => day.amount > 0) ?? false;
  return summary.todaySales === 0 && summary.monthSales === 0 && !weekHasSales;
}
