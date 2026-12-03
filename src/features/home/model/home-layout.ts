/**
 * 홈 카드 배치 설정(2026-12-03 표준안). 화면은 창 크기로 분기하지 않고 이 표 하나만 따른다.
 *
 * - **배열 순서 = 한 칸(폰, medium 창, 손쉬운 사용 글꼴)의 정보 우선순위.** 오늘 매출 → 확인할 일 → 첫 결제 → 요약 타일 → 정산 → 자주 쓰는 기능
 *   → 추이·리포트 → 내 가맹점 → 혜택·세금·공지·고객센터 순이다.
 * - **`pane` = 두 칸(expanded, ≥ 840)에서의 자리.** `main`(넓은 칸 2/3)은 매출·차트 카드, `side`(좁은 칸 1/3)는 짧은 할 일·정산·안내 카드
 *   (Android canonical supporting pane, Shopify 관리자 홈의 2/3 + 1/3). 칸 안 순서는 배열 순서를 그대로 따른다.
 * - 카드는 칸에 고정한다: 높이로 자동 분배(masonry)하지 않는다. 그래야 계정·데이터 상태와 상관없이 늘 같은 자리에 보인다.
 * - 두 칸이 끝나는 높이가 비슷하도록 나눴고(2026-12-03 카드 높이 추정), 좁은 칸 끝은 늘 내용이 있는 고객센터 + 약관이다.
 */
export const HOME_CARDS = [
  { id: 'hero', pane: 'main' },
  { id: 'todo', pane: 'side' },
  { id: 'firstSale', pane: 'side' },
  { id: 'tiles', pane: 'main' },
  { id: 'settlement', pane: 'side' },
  { id: 'quickActions', pane: 'side' },
  { id: 'week', pane: 'main' },
  { id: 'methods', pane: 'main' },
  { id: 'report', pane: 'main' },
  { id: 'store', pane: 'main' },
  { id: 'prepay', pane: 'side' },
  { id: 'vat', pane: 'side' },
  { id: 'notice', pane: 'side' },
  { id: 'support', pane: 'side' },
] as const satisfies readonly { id: string; pane: HomePane }[];

export type HomePane = 'main' | 'side';
export type HomeCardId = (typeof HOME_CARDS)[number]['id'];
