import type { HomeSummary } from './schemas';

type Day = NonNullable<HomeSummary['weeklySales']>[number];

/** 7일 카드용 수치: 가장 많은 날과 오늘 이전 날들의 평균(오늘은 아직 진행 중이라 둘 다 오늘을 뺀다), 막대 높이 기준 최댓값. */
export function summarizeWeek(days: readonly Day[]) {
  const past = days.slice(0, -1);
  const average = past.length > 0 ? Math.round(past.reduce((sum, day) => sum + day.amount, 0) / past.length) : 0;
  const peak = past.reduce<Day | null>((best, day) => (best === null || day.amount > best.amount ? day : best), null);
  const max = Math.max(1, ...days.map((day) => day.amount));
  return { average, peak, max };
}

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

type MethodSale = NonNullable<HomeSummary['paymentMethodSales']>[number];

/** 결제수단별 매출에 합계 대비 비율(정수 %)을 붙인다. 합계가 0이면 모두 0%. */
export function withShares(methods: readonly MethodSale[]) {
  const total = methods.reduce((sum, method) => sum + method.amount, 0);
  return methods.map((method) => ({ ...method, percent: total > 0 ? Math.round((method.amount / total) * 100) : 0 }));
}
