import { dummyDashboardPreview } from './home-dummy';

/**
 * 서버가 아직 주지 않는 홈 카드(정산 달력 미니뷰, 미입금·지급보류, 매출 리포트 미리보기)의 값 모양.
 * 값은 홈 더미 한 벌(`home-dummy.ts`)에서 온다. 서버 계약이 정해지면(`docs/pending-decisions.md` 11) 요약 응답이나 새 API의 값으로 바꾼다.
 * 카드는 이 모양의 값만 받으므로, 바꿀 곳은 화면 훅(`useHomeScreen`) 한 곳이다.
 */

/**
 * 이번 주 평일 하루의 입금. `amount`가 `null`이면 그날 입금이 없다.
 * `paid`: 입금이 확인됐다(서버의 입금 완료 상태). 오늘 건도 확인 전에는 "오늘 입금 예정", 확인 뒤에만 "오늘 입금 완료"(국내 금융 앱 관행, 웹과 같은 기준).
 */
export type SettlementDay = { date: string; amount: number | null; paid: boolean };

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

/**
 * 서버가 아직 주지 않는 카드의 값. 서버 계약 전이라 데이터 출처 스위치(`api/home-data-source.ts`)와 상관없이 더미 한 벌(`home-dummy.ts`)에서 가져온다.
 * `asOf`(수치를 가져온 시각)로 이번 주 날짜를 만든다.
 */
export function dashboardPreview(asOf: number): DashboardPreview {
  return dummyDashboardPreview(asOf);
}
