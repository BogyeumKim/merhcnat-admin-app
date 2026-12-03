import { translate } from '@/shared/i18n';

import type { DashboardPreview, SettlementDay } from './dashboard-preview';
import { todayIsoDate } from './format';
import type { HomeSummary } from './schemas';

/**
 * **홈 더미 데이터 한 벌(2026-12-04).** 서버 연결 전 홈 전체(요약 수치 + 서버 계약 전 카드)를 이 한 곳에서 만든다.
 * 카드끼리 숫자가 맞도록 같은 표에서 계산한다:
 * - 오늘 매출 = 최근 7일의 마지막 날 = 결제수단별 합계(125만, 승인 38건·취소 2건).
 * - 매출 리포트 "이번 주" = 이번 주 월요일부터 오늘까지 일별 매출의 합, "지난주 같은 기간" = 7일 전 같은 구간의 합.
 *   금요일(2026-12-04)에는 435만 · 359.5만(+21%)으로 웹 더미와 같다. 시간대별 막대도 "이번 주" 합계를 나눈 값이다.
 * - 이번 달 = 1일부터 오늘까지 일별 매출의 합(12/4: 370만), 지난달 같은 날까지도 같은 표에서 계산한다.
 * - 다음 정산 = 오늘 이후 첫 입금일(이번 주 정산 목록의 같은 날, 같은 금액). 보류 1건은 웹 정산 더미와 같다.
 * 날짜는 기기 시간대의 오늘을 기준으로 매번 만든다(어느 날 열어도 "오늘"·"이번 주"가 실제 달력과 맞다).
 * 서버가 언어에 맞춰 보낼 표시 문구(결제수단 이름, 정산 주기, 계좌, 결제 서비스)는 현재 UI 언어의 i18n 문구(`home.dummy.*`)로 만든다.
 * 상호·공지 제목은 서버 콘텐츠라 번역하지 않는다. 언어를 바꾸면 쿼리 키(언어 포함)가 바뀌어 다시 만든다.
 * 금액은 예시임을 알 수 있는 둥근 값(웹 더미와 같은 값)만 쓰고, 가맹점·사람을 가리키는 값(실제 상호·사업자번호·계좌)은 넣지 않는다.
 * 서버 연결은 `api/home-data-source.ts`의 스위치 하나로 바꾼다(이 파일은 그때 지운다).
 */

/**
 * 최근 14일 매출(원, 오래된 순, 마지막이 오늘). 지난주 같은 기간 비교에 14일이 필요하다.
 * 웹 더미(리포트·거래·정산 공용, 기준일 2026-12-04 금)와 같은 값: 이번 주 11/30–12/4 = 65·69·65·111·125만(합 435만),
 * 지난주 같은 기간 11/23–11/27 합 359.5만(+21%), 최근 7일 595만, 이번 달 370만.
 */
const DAILY_SALES: readonly number[] = [
  900_000, 610_000, 650_000, 700_000, 640_000, 760_000, 845_000, 920_000, 680_000, 650_000, 690_000, 650_000, 1_110_000, 1_250_000,
];
const TODAY_SALES = DAILY_SALES[DAILY_SALES.length - 1] ?? 0;

/**
 * 요일별 입금액(원, 일요일부터. D+1 영업일 정산에서 수수료를 뺀 값: 월요일은 금·토·일 매출이 한꺼번에 들어온다). 주말은 입금 없음.
 * 이번 주 합계 542만, 금요일 입금 111만(목요일 매출 111만). 웹 정산 더미와 같은 값.
 */
const DEPOSIT_BY_WEEKDAY: readonly (number | null)[] = [null, 2_390_000, 640_000, 680_000, 600_000, 1_110_000, null];

/** 2시간 단위 시간대별 매출 비중(0–2시 … 22–24시): 점심·저녁에 몰리는 흔한 모양. */
const HOURLY_WEIGHTS: readonly number[] = [0, 0, 0, 1, 4, 12, 18, 10, 8, 14, 6, 2];
const ROUND_UNIT = 10_000;

/** 기준 시각에서 `offset`일 전의 ISO 날짜(기기 시간대). */
function daysAgo(asOf: number, offset: number): string {
  const date = new Date(asOf);
  date.setDate(date.getDate() - offset);
  return todayIsoDate(date);
}

/** ISO 날짜의 요일(일 0 … 토 6). */
const weekdayOf = (isoDate: string) => new Date(`${isoDate}T00:00:00`).getDay();

/** 그날의 입금액. 주말은 `null`. */
const depositOn = (isoDate: string) => DEPOSIT_BY_WEEKDAY[weekdayOf(isoDate)] ?? null;

/** 이번 주 월요일부터 오늘까지의 일수(월 1 … 일 7). */
const daysSinceMonday = (asOf: number) => ((new Date(asOf).getDay() + 6) % 7) + 1;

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

/** 합계를 비중대로 1만 원 단위로 나눈다. 반올림 차이는 가장 큰 칸이 받아 합계가 정확히 맞는다. */
function split(total: number, weights: readonly number[]): number[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const parts = weights.map((weight) => Math.round((total * weight) / weightSum / ROUND_UNIT) * ROUND_UNIT);
  const peak = weights.indexOf(Math.max(...weights));
  parts[peak] = (parts[peak] ?? 0) + total - parts.reduce((sum, part) => sum + part, 0);
  return parts;
}

/** 기준 시각이 속한 주(월요일 시작)의 월–금 ISO 날짜. */
function businessDaysOfWeek(asOf: number): string[] {
  const monday = daysSinceMonday(asOf) - 1;
  return Array.from({ length: 5 }, (_, index) => daysAgo(asOf, monday - index));
}

/** 오늘 이후(오늘 포함) 첫 입금일. 주말이면 다음 월요일. */
function nextDeposit(asOf: number): SettlementDay {
  for (let offset = 0; offset < 7; offset += 1) {
    const date = daysAgo(asOf, -offset);
    const amount = depositOn(date);
    if (amount != null) return { date, amount, paid: false };
  }
  return { date: todayIsoDate(new Date(asOf)), amount: null, paid: false };
}

/** 더미 요약(`GET /api/home/summary`와 같은 모양). */
export function dummyHomeSummary(asOf: number): HomeSummary {
  const next = nextDeposit(asOf);
  const { month, lastMonth } = monthToDate(asOf);
  return {
    storeName: '테스트 가맹점',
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
    latestNotice: { id: 'notice-0001', title: '12월 정산 일정 안내', date: daysAgo(asOf, 3) },
    failedCount: 1,
    pendingCancelRequestCount: 1,
    weeklySales: DAILY_SALES.slice(-7).map((amount, index) => ({ date: daysAgo(asOf, 6 - index), amount })),
    paymentMethodSales: [
      { name: translate('home.dummy.methodCard'), amount: 1_030_000 },
      { name: translate('home.dummy.methodEasyPay'), amount: 170_000 },
      { name: translate('home.dummy.methodMessaging'), amount: TODAY_SALES - 1_030_000 - 170_000 },
    ],
    store: {
      normal: true,
      bizNo: '000-00-*****',
      settlementCycle: translate('home.dummy.settlementCycle'),
      settlementAccount: translate('home.dummy.settlementAccount'),
      services: translate('home.dummy.services'),
    },
  };
}

/** 더미 미리보기(서버 계약 전 카드: 이번 주 정산, 확인할 일의 지급 보류, 매출 리포트). */
export function dummyDashboardPreview(asOf: number): DashboardPreview {
  const span = daysSinceMonday(asOf);
  const thisWeek = sumDays(0, span);
  return {
    payoutHoldCount: 1,
    // 지난 날은 입금 완료, 오늘·앞날은 예정(오늘 건은 아직 입금 확인 전: "오늘 입금 예정").
    settlementWeek: businessDaysOfWeek(asOf).map((date) => ({ date, amount: depositOn(date), paid: date < todayIsoDate(new Date(asOf)) })),
    salesReport: { thisWeek, lastWeekToDate: sumDays(7, span), hourly: split(thisWeek, HOURLY_WEIGHTS) },
  };
}
