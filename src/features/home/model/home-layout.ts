import type { WindowWidthClass } from '@/shared/theme';

/**
 * 홈 카드 배치 설정(2026-12-03 표준안). 화면은 창 크기로 분기하지 않고 이 표 하나만 따른다.
 *
 * - **배열 순서 = 한 칸(폰, medium 창, 손쉬운 사용 글꼴)의 정보 우선순위.** 오늘 매출 → 확인할 일 → 첫 결제 → 요약 타일 → 정산 → 자주 쓰는 기능
 *   → 추이·리포트 → 내 가맹점 → 혜택·세금·공지·고객센터 순이다.
 * - **`pane` = 두 칸(넓은 창 ≥ 600, 손쉬운 사용 글꼴 아님)에서의 자리.** `main`(넓은 칸)은 매출·차트 카드, `side`(좁은 칸)는 짧은 할 일·정산·안내 카드
 *   (Android canonical supporting pane, Shopify 관리자 홈의 2/3 + 1/3). 칸 안 순서는 배열 순서를 그대로 따른다. 폭 비율은 아래 `HOME_PANE_FLEX`.
 * - 카드는 칸에 고정한다: 높이로 자동 분배(masonry)하지 않는다. 그래야 계정·데이터 상태와 상관없이 늘 같은 자리에 보인다.
 * - 두 칸이 끝나는 높이가 비슷하도록 나눴고, 좁은 칸 끝은 늘 내용이 있는 고객센터 + 약관이다.
 *   2026-12-04: 더미 한 벌로 모든 카드가 채워진 펼친 Fold(1:1)·Duo(2/3 + 1/3) 캡처에서 좁은 칸이 약관 아래로 크게 비어(넓은 칸이 김)
 *   "오늘 결제수단별 매출"(짧은 구성비 위젯, Shopify 사이드바의 채널별 매출처럼)을 좁은 칸으로 옮겼다. 한 칸 순서는 그대로다.
 */
export const HOME_CARDS = [
  { id: 'hero', pane: 'main' },
  { id: 'todo', pane: 'side' },
  { id: 'firstSale', pane: 'side' },
  { id: 'tiles', pane: 'main' },
  { id: 'settlement', pane: 'side' },
  { id: 'quickActions', pane: 'side' },
  { id: 'week', pane: 'main' },
  { id: 'methods', pane: 'side' },
  { id: 'report', pane: 'main' },
  { id: 'store', pane: 'main' },
  { id: 'prepay', pane: 'side' },
  { id: 'vat', pane: 'side' },
  { id: 'notice', pane: 'side' },
  { id: 'support', pane: 'side' },
] as const satisfies readonly { id: string; pane: HomePane }[];

export type HomePane = 'main' | 'side';

/**
 * 두 칸의 폭 비율(창 폭 클래스별, `flex` 값). expanded(≥ 840)는 2:1(supporting pane 2/3 + 1/3).
 * medium(600–839, 펼친 Fold 816dp)은 1:1: 2:1이면 좁은 칸이 약 180–250dp, 3:2여도 600dp 창에서 약 220dp라 카드가 들어가지 않는다.
 * 1:1이면 칸마다 약 280(600dp)–390dp(Fold)로 폰 한 컬럼과 비슷하다. 칸 배치(`pane`)는 비율과 상관없이 같다.
 * compact는 늘 한 칸이라 쓰이지 않는다(표를 빠짐없이 두려고 medium과 같게 둠).
 */
export const HOME_PANE_FLEX: Record<WindowWidthClass, Record<HomePane, number>> = {
  compact: { main: 1, side: 1 },
  medium: { main: 1, side: 1 },
  expanded: { main: 2, side: 1 },
};
export type HomeCardId = (typeof HOME_CARDS)[number]['id'];
