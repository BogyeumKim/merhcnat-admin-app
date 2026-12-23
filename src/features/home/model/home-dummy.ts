import { todayIsoDate } from '@/shared/lib/iso-date';

import { shiftDate } from './charts';
import type { DashboardPreview } from './dashboard-preview';
import type { HomeSummary } from './schemas';

/**
 * **홈 더미 데이터 한 벌(2026-12-04, 2026-12-06 홈 개편으로 줄임).** 서버 연결 전 홈 전체(요약 수치 + 서버 계약 전 값)를 이 한 곳에서 만든다.
 * 카드끼리 숫자가 맞도록 같은 표에서 계산한다:
 * - 오늘 매출 = 최근 7일의 마지막 날(125만). 이번 달 = 1일부터 오늘까지 일별 매출의 합, 지난달 같은 날까지도 같은 표에서 계산한다.
 * - 결제 수단별 매출의 합 = 오늘 매출(125만).
 * - 다음 정산 = 오늘 이후 첫 평일과 웹 정산 더미의 오늘 입금 예정액. 보류 1건은 웹 정산 더미와 같다.
 * 날짜는 기기 시간대의 오늘을 기준으로 매번 만든다(어느 날 열어도 "오늘"이 실제 달력과 맞다). 상호는 서버 콘텐츠라 번역하지 않는다.
 * 금액은 예시임을 알 수 있는 둥근 값(웹 더미와 같은 값)만 쓰고, 가맹점·사람을 가리키는 값은 넣지 않는다.
 * 쓰는 곳은 개발 빌드뿐이다(`api/home-api.ts`의 `HOME_DUMMY = __DEV__`). 릴리스는 서버 값, 서버 계약 전 값은 0.
 */

/** 최근 14일 매출(원, 오래된 순, 마지막이 오늘). 웹 더미(기준일 2026-12-04 금)와 같은 값. 그보다 앞선 날은 같은 흐름을 되풀이한다. */
const DAILY_SALES: readonly number[] = [
  900_000, 610_000, 650_000, 700_000, 640_000, 760_000, 845_000, 920_000, 680_000, 650_000, 690_000, 650_000, 1_110_000, 1_250_000,
];
const TODAY_SALES = DAILY_SALES[DAILY_SALES.length - 1] ?? 0;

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

/** 더미 요약(`GET /api/home/summary`와 같은 모양). */
export function dummyHomeSummary(asOf: number): HomeSummary {
  const next = nextDeposit(asOf);
  const { month, lastMonth } = monthToDate(asOf);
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
    failedCount: 1,
    pendingCancelRequestCount: 1,
    store: { normal: true },
    // 웹 공지 더미의 같은 글(id·제목, 웹 `notice-dummy.ts`): 가장 최근 일반 공지와 무이자 할부 안내.
    latestNotice: { id: 'notice-1', title: '[예시] 문자 결제 요청 기능 개선 (샘플 공지 1)' },
    installmentNotice: { id: 'notice-installment-202612', title: '[예시] 12월 카드사 무이자 할부 안내' },
  };
}

/** 더미 미리보기(서버 계약 전 값). `today`는 화면의 기준 날짜. */
export function dummyDashboardPreview(today: string): DashboardPreview {
  return {
    payoutHoldCount: 1,
    unreadCount: 3,
    deposits: DEPOSITS_BY_OFFSET.map(([offset, amount]) => ({ date: shiftDate(today, offset), amount })).filter(({ date }) => !isWeekend(date)),
    paymentMix: { credit: 680_000, debit: 310_000, easyPay: 160_000, transfer: 60_000, other: 40_000 },
  };
}
