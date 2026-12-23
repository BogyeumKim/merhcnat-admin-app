/**
 * 메뉴·할 일처럼 "무엇인지" 알리는 여러 색 그림(토스·SOL 전체 메뉴). 도구·이동 아이콘(뒤로, 쉐브론, 새로고침)은 단색 `icons.ts`를 쓴다.
 * Microsoft Fluent UI System Icons의 color 세트(MIT, `assets/color-icons/LICENSE`)를 그대로 옮겼다. 앱과 웹이 같은 뜻에 같은 그림을 쓴다.
 * SVG 필터(그림자)는 iOS가 그리지 못해 뺀다(calendar).
 */
export const colorIcons = {
  transactions: require('@/assets/color-icons/receipt.svg'),
  settlementCalendar: require('@/assets/color-icons/calendar.svg'),
  salesReport: require('@/assets/color-icons/data-bar-vertical-ascending.svg'),
  depositReport: require('@/assets/color-icons/coin-multiple.svg'),
  vatReport: require('@/assets/color-icons/building-government.svg'),
  documents: require('@/assets/color-icons/document-folder.svg'),
  store: require('@/assets/color-icons/building-store.svg'),
  faq: require('@/assets/color-icons/question-circle.svg'),
  paymentFailed: require('@/assets/color-icons/dismiss-circle.svg'),
  cancelRequest: require('@/assets/color-icons/clipboard-text-edit.svg'),
  payoutHold: require('@/assets/color-icons/clock.svg'),
  done: require('@/assets/color-icons/checkmark-circle.svg'),
  notice: require('@/assets/color-icons/megaphone-loud.svg'),
} as const satisfies Record<string, number>;

export type ColorIconName = keyof typeof colorIcons;
