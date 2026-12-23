import { todayIsoDate } from '@/shared/lib/iso-date';

/** 하루 금액. `null`은 받지 못했거나 서버가 보내지 않은 값(0원과 다르다). */
export type DayAmount = { date: string; amount: number | null };

/** ISO 날짜에서 `days`일 옮긴 날짜(기기 시간대 달력). */
export function shiftDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00`);
  date.setDate(date.getDate() + days);
  return todayIsoDate(date);
}

/** 오늘로 끝나는 7일. 서버가 7일을 보내지 않았을 때 요일 칸만 그리려고 쓴다. */
export const emptyWeek = (today: string): DayAmount[] =>
  Array.from({ length: 7 }, (_, index) => ({ date: shiftDate(today, index - 6), amount: null }));

/** 정산 띠의 월–금. 주말에는 입금이 없으므로 다음 주를 보인다. */
export function businessWeek(today: string): { days: string[]; next: boolean } {
  const weekday = new Date(`${today}T00:00:00`).getDay();
  const next = weekday === 0 || weekday === 6;
  const monday = shiftDate(today, weekday === 6 ? 2 : 1 - weekday);
  return { days: Array.from({ length: 5 }, (_, index) => shiftDate(monday, index)), next };
}

/** 0원도 자리가 보이게 남기는 막대의 최소 높이(전체 높이 비율). */
const STUB = 0.04;

/** `neutral`: 강조 없이 모두 같은 색(금액 숨김). */
export type WeekBars = { neutral?: true; maxValue: number; zeroAt: number; bars: ({ base: number; value: number } | null)[] };

/**
 * 일별 금액 → 막대. 취소가 결제보다 많은 날(음수)은 0선 아래로 내려간다: 전체 폭(최고 + 최저)을 한 축으로 두고
 * 막대마다 시작점(`base`)을 준다. 값이 없는 날은 `null`(막대 없음), 0원은 최소 높이.
 */
export function weekBars(amounts: readonly (number | null)[]): WeekBars {
  const values = amounts.map((amount) => amount ?? 0);
  const above = Math.max(0, ...values);
  const below = Math.max(0, ...values.map((value) => -value));
  // 모두 0이면 축을 1로 둔다(최소 높이가 축 전체가 되어 꽉 찬 막대로 그려지지 않게).
  const range = above + below || 1;
  const stub = range * STUB;
  return {
    maxValue: Math.max(range, below + stub),
    zeroAt: below,
    bars: amounts.map((amount) => {
      if (amount === null) return null;
      return amount < 0 ? { base: below + amount, value: -amount } : { base: below, value: Math.max(amount, stub) };
    }),
  };
}

/** 금액 숨김: 높이로 매출 흐름이 드러나지 않게 모두 같은 높이·같은 색 막대. */
export const hiddenWeekBars = (count: number): WeekBars => ({
  neutral: true,
  maxValue: 5,
  zeroAt: 0,
  bars: Array.from({ length: count }, () => ({ base: 0, value: 2 })),
});

/** 금액들의 비율(정수 %, 합 100). 취소가 더 많아 음수인 항목은 0으로 본다. 모두 0이면 모두 0. */
export function mixShares(amounts: readonly number[]): number[] {
  const values = amounts.map((amount) => Math.max(0, amount));
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) return values;
  const exact = values.map((value) => (value / total) * 100);
  const shares = exact.map(Math.floor);
  const left = 100 - shares.reduce((sum, share) => sum + share, 0);
  // 반올림 합이 99·101이 되지 않게 소수점이 큰 순서로 1씩 나눠 준다.
  const byRemainder = exact.map((value, index) => ({ index, rest: value % 1 })).sort((a, b) => b.rest - a.rest);
  const extra = new Set(byRemainder.slice(0, left).map(({ index }) => index));
  return shares.map((share, index) => (extra.has(index) ? share + 1 : share));
}

/** 두 금액의 막대 길이(0–1). 큰 쪽이 1이고 음수는 0. */
export function pairRatios(current: number | null, previous: number | null) {
  const values = [Math.max(0, current ?? 0), Math.max(0, previous ?? 0)] as const;
  const max = Math.max(...values) || 1;
  return { current: values[0] / max, previous: values[1] / max };
}

/** 격자 칸 수: 후보(많은 순) 가운데 칸 폭이 `minCell` 이상인 첫 값. 큰 글꼴은 `minCell`에 글꼴 배율을 곱해 넘긴다. */
export function gridColumns(options: readonly number[], width: number, minCell: number): number {
  return options.find((columns) => width / columns >= minCell) ?? 1;
}
