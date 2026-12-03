import { todayIsoDate } from './format';

/**
 * **더미 데이터(2026-12-03 홈 표준안).** 서버가 아직 주지 않는 홈 카드(정산 달력 미니뷰, 미입금·지급보류, 매출 리포트 미리보기)의
 * 화면 확인용 값이다. 금액은 한눈에 예시임을 알 수 있는 둥근 값만 쓰고, 가맹점·사람을 가리키는 값은 넣지 않는다.
 * 서버 계약이 정해지면(`docs/pending-decisions.md` 11) 요약 응답이나 새 API의 값으로 바꾸고 이 파일을 지운다.
 * 카드는 이 모양의 값만 받으므로, 바꿀 곳은 화면 훅(`useHomeScreen`) 한 곳이다.
 */

/** 이번 주 평일 하루의 입금. `amount`가 `null`이면 그날 입금이 없다. */
export type SettlementDay = { date: string; amount: number | null };

export type SalesReport = {
  /** 이번 주 월요일 0시부터 지금까지의 매출. */
  thisWeek: number;
  /** 지난주 월요일 0시부터 같은 요일·시각까지의 매출. */
  lastWeekToDate: number;
  /** 이번 주 2시간 단위 시간대별 매출 12칸(0–2시, 2–4시, … 22–24시). */
  hourly: readonly number[];
};

export type DashboardPreview = {
  /** 미입금·지급보류 건수(확인할 일 행, 0이면 행 없음). */
  payoutHoldCount: number;
  /** 이번 주 월–금 입금(정산 달력 미니뷰). 빈 배열이면 카드가 빈 상태를 보인다. */
  settlementWeek: SettlementDay[];
  /** 매출 리포트 미리보기. `null`이면 카드가 빈 상태를 보인다. */
  salesReport: SalesReport | null;
};

/** 월–금 입금 예시 금액(원). 날짜는 기준 시각의 이번 주로 매번 계산한다. */
const DUMMY_SETTLEMENT_AMOUNTS: readonly (number | null)[] = [1_000_000, 1_200_000, null, 900_000, 1_300_000];
/** 2시간 단위 시간대별 매출 예시(원): 점심·저녁에 많은 흔한 모양. */
const DUMMY_HOURLY: readonly number[] = [
  0, 0, 0, 50_000, 200_000, 600_000, 900_000, 500_000, 400_000, 700_000, 300_000, 100_000,
];

const WEEKDAYS = 5;

/** 기준 시각이 속한 주(월요일 시작)의 월–금 ISO 날짜. */
export function businessDaysOfWeek(asOf: number): string[] {
  const start = new Date(asOf);
  // getDay(): 일 0 … 토 6. 월요일까지 거슬러 간다(일요일은 지난 월요일).
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return Array.from({ length: WEEKDAYS }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return todayIsoDate(date);
  });
}

/** 더미 미리보기 값. `asOf`(수치를 가져온 시각)로 이번 주 날짜를 만든다. */
export function dashboardPreview(asOf: number): DashboardPreview {
  return {
    payoutHoldCount: 1,
    settlementWeek: businessDaysOfWeek(asOf).map((date, index) => ({ date, amount: DUMMY_SETTLEMENT_AMOUNTS[index] ?? null })),
    salesReport: { thisWeek: 4_200_000, lastWeekToDate: 3_750_000, hourly: DUMMY_HOURLY },
  };
}
