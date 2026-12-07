import type { WindowWidthClass } from '@/shared/theme';

/**
 * 홈 카드 배치 설정(2026-12-06 재구성). 화면은 창 크기로 분기하지 않고 이 표 하나만 따른다.
 *
 * - **배열 순서 = 한 칸(폰)의 정보 우선순위.** 오늘 매출 → 확인할 일 → 정산 예정 → 이번 달 매출 → 바로가기 → 공지 → 첫 결제 안내.
 *   금액 카드는 "큰 금액 + 한 줄 + 회색 버튼" 하나씩이고 차트는 두지 않는다(자세한 내용은 버튼이 여는 웹 화면).
 * - **`pane` = 두 칸(`useWindowLayout().dashboardColumns`: 넓은 창 ≥ 600, 손쉬운 사용 글꼴 아님)에서의 자리.** `main`(넓은 칸)은 매출·할 일, `side`(좁은 칸)는 정산·바로가기·공지·안내
 *   (Android canonical supporting pane, Shopify 관리자 홈의 2/3 + 1/3). 칸 안 순서는 배열 순서를 그대로 따른다. 폭 비율은 아래 `HOME_PANE_FLEX`.
 * - 카드는 칸에 고정한다: 높이로 자동 분배(masonry)하지 않는다. 그래야 계정·데이터 상태와 상관없이 늘 같은 자리에 보인다.
 * - "금액 숨기기" 글자 링크는 카드가 아니라 표 아래(두 칸이면 두 칸 아래 가운데)에 둔다.
 */
export const HOME_CARDS = [
  { id: 'hero', pane: 'main' },
  { id: 'todo', pane: 'main' },
  { id: 'settlement', pane: 'side' },
  { id: 'month', pane: 'main' },
  { id: 'shortcuts', pane: 'side' },
  // 공지(카드사 무이자 + 최근 공지 두 줄, 2026-12-07): 매출·정산보다 위에 두지 않는다.
  { id: 'notices', pane: 'side' },
  { id: 'firstSale', pane: 'side' },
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
