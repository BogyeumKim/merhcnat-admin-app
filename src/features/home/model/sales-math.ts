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
