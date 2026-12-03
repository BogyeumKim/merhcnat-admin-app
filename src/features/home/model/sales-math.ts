import { todayIsoDate } from './format';
import type { HomeSummary } from './schemas';

type Day = NonNullable<HomeSummary['weeklySales']>[number];

/**
 * 7일 카드용 수치: 가장 많은 날과 오늘 이전 날들의 평균(오늘은 아직 진행 중이라 둘 다 오늘을 뺀다), 막대 높이 기준 최댓값.
 * 매출이 한 번도 없으면 `empty`(빈 상태 문구), 매출이 있는 지난 날이 없으면 `peak`는 `null`(해석 문장 생략).
 */
export function summarizeWeek(days: readonly Day[]) {
  const past = days.slice(0, -1);
  const average = past.length > 0 ? Math.round(past.reduce((sum, day) => sum + day.amount, 0) / past.length) : 0;
  const peak = past.reduce<Day | null>((best, day) => (day.amount > (best?.amount ?? 0) ? day : best), null);
  const max = Math.max(1, ...days.map((day) => day.amount));
  return { average, averageDays: past.length, peak, max, empty: days.every((day) => day.amount <= 0) };
}

/**
 * 서버가 최근 7일을 보내지 않았을 때 7일 카드의 빈 틀: `asOf`(수치를 가져온 시각)로 끝나는 7일, 모두 0원(오래된 순).
 * 요일 칸을 그리기 위한 화면용 값이고 서버 필드를 대신하지 않는다(카드는 이때 빈 상태 문구를 보인다).
 */
export function emptyWeek(asOf: number): Day[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(asOf);
    date.setDate(date.getDate() - (6 - index));
    return { date: todayIsoDate(date), amount: 0 };
  });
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

/**
 * 아직 결제를 한 번도 받지 않은 가맹점(개통 직후 등): 오늘·이번 달 매출이 0이고 최근 7일에도 매출이 없다.
 * 이때 홈은 7일 카드의 빈 상태에 더해 첫 결제 안내 카드(`FirstSaleCard`, 다음 행동)를 보인다. 계정 유형이 아니라 수치로만 정한다.
 */
export function awaitsFirstSale(summary: HomeSummary) {
  const weekHasSales = summary.weeklySales?.some((day) => day.amount > 0) ?? false;
  return summary.todaySales === 0 && summary.monthSales === 0 && !weekHasSales;
}

type MethodSale = NonNullable<HomeSummary['paymentMethodSales']>[number];

/** 결제수단별 매출에 합계 대비 비율(정수 %)을 붙인다. 합계가 0이면 모두 0%. */
export function withShares(methods: readonly MethodSale[]) {
  const total = methods.reduce((sum, method) => sum + method.amount, 0);
  return methods.map((method) => ({ ...method, percent: total > 0 ? Math.round((method.amount / total) * 100) : 0 }));
}
