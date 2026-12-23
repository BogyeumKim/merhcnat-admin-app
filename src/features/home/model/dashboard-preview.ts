import type { DayAmount } from './charts';

/** 결제 수단(차트 색 순서와 같다: chart1 → chart4, 그 외는 중립). */
export const MIX_KEYS = ['credit', 'debit', 'easyPay', 'transfer', 'other'] as const;
export type MixKey = (typeof MIX_KEYS)[number];

/**
 * 서버가 아직 주지 않는 홈 값(미입금·지급보류 건수, 읽지 않은 알림 수, 입금일별 금액, 결제 수단별 매출)의 모양. 값은 홈 더미 한 벌(`home-dummy.ts`)에서 온다.
 * 서버 계약이 정해지면(`docs/pending-decisions.md` 11) 요약 응답이나 새 API의 값으로 바꾼다. 바꿀 곳은 화면 훅(`useHomeScreen`) 한 곳이다.
 */
export type DashboardPreview = {
  /** 미입금·지급보류 건수(확인할 일 행, 0이면 행 없음). */
  payoutHoldCount: number;
  /** 읽지 않은 알림 수(홈 종 버튼의 빨간 점). 서버 계약 승인: `GET /api/notifications/unread-count` → `{ unreadCount }`(2026-12-06), 연결 전 더미. */
  unreadCount: number;
  /** 입금일별 입금액(정산 띠). 없는 날은 넣지 않는다. */
  deposits: readonly DayAmount[];
  /** 오늘 결제 수단별 매출. `null`은 아직 받을 곳이 없음(출시 빌드). */
  paymentMix: Record<MixKey, number> | null;
};
