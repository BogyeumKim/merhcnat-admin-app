/**
 * 서버가 아직 주지 않는 홈 값(미입금·지급보류 건수)의 모양. 값은 홈 더미 한 벌(`home-dummy.ts`)에서 온다.
 * 서버 계약이 정해지면(`docs/pending-decisions.md` 11) 요약 응답이나 새 API의 값으로 바꾼다. 바꿀 곳은 화면 훅(`useHomeScreen`) 한 곳이다.
 */
export type DashboardPreview = {
  /** 미입금·지급보류 건수(확인할 일 행, 0이면 행 없음). */
  payoutHoldCount: number;
};
