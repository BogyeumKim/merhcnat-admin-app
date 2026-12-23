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
  payoutHold: require('@/assets/color-icons/clock.svg'),
  done: require('@/assets/color-icons/checkmark-circle.svg'),
  averagePayment: require('@/assets/color-icons/data-trending.svg'),
  largestPayment: require('@/assets/color-icons/trophy.svg'),
  cancelledAmount: require('@/assets/color-icons/history.svg'),
  notice: require('@/assets/color-icons/megaphone-loud.svg'),
  // 설정
  language: require('@/assets/color-icons/globe.svg'),
  theme: require('@/assets/color-icons/paint-brush.svg'),
  hideAmounts: require('@/assets/color-icons/lock-shield.svg'),
  notifications: require('@/assets/color-icons/alert.svg'),
  password: require('@/assets/color-icons/person-key.svg'),
  biometric: require('@/assets/color-icons/scan-person.svg'),
  device: require('@/assets/color-icons/phone.svg'),
  /** 색 없는 동작이라 한 색 선 그림(`MONO_ICONS`): 로그아웃에 색 그림을 쓰는 앱을 찾지 못했다. */
  signOut: require('@/assets/color-icons/sign-out.svg'),
  // 로그인 도움말·인증 수단
  userId: require('@/assets/color-icons/contact-card.svg'),
  accountLock: require('@/assets/color-icons/lock-closed.svg'),
  code: require('@/assets/color-icons/number-symbol-square.svg'),
  signUp: require('@/assets/color-icons/person-add.svg'),
  sms: require('@/assets/color-icons/chat.svg'),
  mail: require('@/assets/color-icons/mail.svg'),
} as const satisfies Record<string, number>;

export type ColorIconName = keyof typeof colorIcons;

/** 타일 위에서 보조 글자색을 입히는 한 색 그림. */
export const MONO_ICONS: ReadonlySet<ColorIconName> = new Set(['signOut']);
