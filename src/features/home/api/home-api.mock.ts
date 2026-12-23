import { todayIsoDate } from '@/shared/lib/iso-date';

import { shiftDate } from '../model/charts';
import type { HomeSummary } from '../model/schemas';

/**
 * mock 모드(`EXPO_PUBLIC_API_MOCK=1`) 홈 요약. 서버 없이 화면을 볼 때만 쓰고 그 밖의 개발 빌드와 릴리스는 서버 값이다.
 * 카드끼리 숫자가 맞도록 같은 표에서 계산한다(오늘 매출 = 7일의 마지막 날 = 시간대별 합, 다음 입금 = 입금 띠의 그날).
 * 금액은 예시임을 알 수 있는 둥근 값만 쓰고, 가맹점·사람을 가리키는 값은 넣지 않는다.
 */

/** 최근 14일 매출(원, 오래된 순, 마지막이 오늘). 웹 더미(기준일 2026-12-04 금)와 같은 값. 그보다 앞선 날은 같은 흐름을 되풀이한다. */
const DAILY_SALES: readonly number[] = [
  900_000, 610_000, 650_000, 700_000, 640_000, 760_000, 845_000, 920_000, 680_000, 650_000, 690_000, 650_000, 1_110_000, 1_250_000,
];
const TODAY_SALES = DAILY_SALES[DAILY_SALES.length - 1] ?? 0;

/** 9시부터 시간마다의 매출. 합은 오늘 매출, 어제는 7일 표의 어제와 같다. */
const fromNine = (amounts: readonly number[]) => Array.from({ length: 24 }, (_, hour) => amounts[hour - 9] ?? 0);
const TODAY_BY_HOUR = fromNine([60_000, 90_000, 150_000, 320_000, 280_000, 160_000, 110_000, 80_000]);
const YESTERDAY_BY_HOUR = fromNine([40_000, 70_000, 110_000, 210_000, 180_000, 90_000, 60_000, 80_000, 120_000, 100_000, 50_000]);

/** 다음 입금액(원). 웹 정산 더미의 "오늘 입금 예정" 값(`HOME_ALIGNED_DEPOSITS`의 0일)과 같아 어느 요일에 열어도 두 화면이 맞다. */
const NEXT_DEPOSIT_AMOUNT = 1_110_000;

/** 오늘로부터 며칠 뒤(음수는 지난날) → 입금액. 웹 정산 더미와 같은 값이고, 내일은 오늘 매출에서 수수료를 뺀 값이다. */
const DEPOSITS_BY_OFFSET: readonly (readonly [offset: number, amount: number])[] = [
  [-4, 2_390_000],
  [-3, 640_000],
  [-2, 680_000],
  [-1, 600_000],
  [0, NEXT_DEPOSIT_AMOUNT],
  [1, 1_221_130],
];

/** 기준 시각에서 `offset`일 전의 ISO 날짜(기기 시간대). */
function daysAgo(asOf: number, offset: number): string {
  const date = new Date(asOf);
  date.setDate(date.getDate() - offset);
  return todayIsoDate(date);
}

/** ISO 날짜의 요일(일 0 … 토 6). */
const weekdayOf = (isoDate: string) => new Date(`${isoDate}T00:00:00`).getDay();

/** 주말은 입금일이 아니다. */
const isWeekend = (isoDate: string) => [0, 6].includes(weekdayOf(isoDate));

/** `offset`일 전의 매출. 14일보다 앞선 날은 같은 14일 흐름을 되풀이한다(이번 달·지난달 합계용). */
function salesDaysAgo(offset: number): number {
  const length = DAILY_SALES.length;
  return DAILY_SALES[(((length - 1 - offset) % length) + length) % length] ?? 0;
}

/** 오늘로부터 `skip`일 앞에서 시작해 과거로 `count`일의 합(예: `sumDays(0, 5)` = 오늘 포함 5일). */
function sumDays(skip: number, count: number): number {
  return Array.from({ length: count }, (_, index) => salesDaysAgo(skip + index)).reduce((sum, amount) => sum + amount, 0);
}

/**
 * 이번 달 1일부터 오늘까지의 합과, 지난달 1일부터 같은 날(지난달이 짧으면 말일)까지의 합.
 * 이번 달 매출이 최근 7일·이번 주 숫자와 같은 일별 표에서 나온다(2026-12-04 결정: 더미는 카드끼리의 일관성 우선).
 */
function monthToDate(asOf: number): { month: number; lastMonth: number } {
  const today = new Date(asOf);
  const day = today.getDate();
  const lastMonthLength = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  // 지난달 k일은 오늘로부터 (지난달 말일 - k) + 오늘 일수만큼 전이다. k = 1 … min(오늘 일수, 지난달 말일).
  const lastMonthDays = Math.min(day, lastMonthLength);
  return {
    month: sumDays(0, day),
    lastMonth: sumDays(lastMonthLength - lastMonthDays + day, lastMonthDays),
  };
}

/** 오늘 이후(오늘 포함) 첫 입금일. 주말이면 다음 월요일. */
function nextDeposit(asOf: number): { date: string; amount: number | null } {
  for (let offset = 0; offset < 7; offset += 1) {
    const date = daysAgo(asOf, -offset);
    if (!isWeekend(date)) return { date, amount: NEXT_DEPOSIT_AMOUNT };
  }
  return { date: todayIsoDate(new Date(asOf)), amount: null };
}

/** `GET /api/home/summary`와 같은 모양. */
export function mockHomeSummary(asOf: number): HomeSummary {
  const next = nextDeposit(asOf);
  const { month, lastMonth } = monthToDate(asOf);
  const today = todayIsoDate(new Date(asOf));
  return {
    // 웹 가맹점 더미의 첫 가맹점과 같은 상호·MID: 상단 상호를 누르면 웹 가맹점 정보 상세가 이 가맹점을 연다.
    storeName: '테스트 가맹점 1호점',
    merchantId: 'TESTMID0001',
    // 여러 가맹점 계정의 상단 범위 이름표("가맹점 22곳"): 웹 더미 가맹점 목록(전체 22곳)과 같은 수.
    merchantCount: 22,
    todaySales: TODAY_SALES,
    approvalCount: 38,
    cancellationCount: 2,
    nextDepositAmount: next.amount,
    nextDepositDate: next.amount == null ? null : next.date,
    monthSales: month,
    lastMonthSalesToDate: lastMonth,
    yesterdaySalesToNow: 1_090_000,
    weeklySales: DAILY_SALES.slice(-7).map((amount, index) => ({ date: daysAgo(asOf, 6 - index), amount })),
    salesByHour: { today: TODAY_BY_HOUR, yesterday: YESTERDAY_BY_HOUR },
    paymentStats: { average: 34_000, largest: 180_000, cancelled: 42_000 },
    deposits: DEPOSITS_BY_OFFSET.map(([offset, amount]) => ({ date: shiftDate(today, offset), amount })).filter(({ date }) => !isWeekend(date)),
    failedCount: 1,
    payoutHoldCount: 1,
    interestFreeCount: 6,
    store: { normal: true },
  };
}
