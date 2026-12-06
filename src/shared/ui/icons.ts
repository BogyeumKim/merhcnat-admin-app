import { Icon } from '@expo/ui';

/**
 * 앱의 모든 아이콘(의미 이름 → 플랫폼 네이티브 쌍)을 정의하는 단일 장소. 화면/컴포넌트는 `icons.<이름>`만 쓰고
 * `{ ios, android }`를 직접 쓰지 않는다(훅 `check-icon-map.sh`가 차단).
 *
 * - iOS는 SF Symbols(Apple HIG), Android는 `@expo/material-symbols` XML(Material 3): `@expo/ui` `Icon`의 동작 방식이며
 *   두 플랫폼 공통 세트는 없다. 의도된 선택이다.
 * - `Icon.select` + `import('*.xml')` 형태를 지킨다: `@expo/ui` babel 플러그인이 호출을 대상 플랫폼 값으로 바꿔
 *   다른 플랫폼 에셋이 번들에 들어가지 않는다(평범한 객체는 양쪽 에셋이 모두 실린다). 인자는 객체 리터럴이어야 한다.
 * - 하단 탭 아이콘은 `NativeTabs` API(`sf`/`md` 문자열)가 달라 `core/navigation/app-tabs/config/tabs.ts`에 있다.
 */
export const icons = {
  // 이동·펼침
  /** 화면 뒤로 가기(커스텀 헤더). iOS HIG의 chevron, Android M3의 화살표(도구 아이콘이라 Rounded). */
  back: Icon.select({ ios: 'chevron.left', android: import('@/assets/icons/arrow-back-rounded.xml') }),
  chevronRight: Icon.select({ ios: 'chevron.right', android: import('@expo/material-symbols/chevron_right.xml') }),
  chevronUp: Icon.select({ ios: 'chevron.up', android: import('@expo/material-symbols/keyboard_arrow_up.xml') }),
  chevronDown: Icon.select({ ios: 'chevron.down', android: import('@expo/material-symbols/keyboard_arrow_down.xml') }),
  arrowRight: Icon.select({ ios: 'arrow.right', android: import('@expo/material-symbols/arrow_forward.xml') }),
  /** 누르면 선택 메뉴가 열리는 행의 끝 표시(설정 > 언어). iOS 메뉴 피커의 위아래 chevron, Android M3 드롭다운 화살표. */
  menuDisclosure: Icon.select({ ios: 'chevron.up.chevron.down', android: import('@expo/material-symbols/arrow_drop_down.xml') }),
  /** 선택 목록에서 고른 항목 표시(Android 드롭다운 메뉴 항목 끝. iOS 메뉴는 시스템이 체크 표시를 그린다). */
  selected: Icon.select({ ios: 'checkmark', android: import('@expo/material-symbols/check.xml') }),

  // 동작
  /** 시트/화면 닫기(상단 바의 X). 입력 지우기(`clear`)와 다른 의미라 별도 이름. */
  close: Icon.select({ ios: 'xmark', android: import('@/assets/icons/close-rounded.xml') }),
  /** 홈 "HH:mm 기준 ↻" 새로고침(도구 아이콘, 늘 보인다). */
  refresh: Icon.select({ ios: 'arrow.clockwise', android: import('@/assets/icons/refresh-rounded.xml') }),
  download: Icon.select({ ios: 'arrow.down.to.line', android: import('@expo/material-symbols/download.xml') }),
  /** 홈 상단 알림(도구 아이콘): 채운 모양(iOS `.fill`, Android Rounded fill). 토스·SOL·당근 상단 바처럼 무채색으로 그린다. */
  notifications: Icon.select({ ios: 'bell.fill', android: import('@/assets/icons/notifications-rounded-fill.xml') }),
  /** 입력 지우기(채운 X 원, Android Rounded fill). */
  clear: Icon.select({ ios: 'xmark.circle.fill', android: import('@/assets/icons/cancel-rounded-fill.xml') }),
  passwordShow: Icon.select({ ios: 'eye', android: import('@expo/material-symbols/visibility.xml') }),
  passwordHide: Icon.select({ ios: 'eye.slash', android: import('@expo/material-symbols/visibility_off.xml') }),

  // 알림·상태(Android는 Material Symbols Rounded, 2026-12-06)
  error: Icon.select({ ios: 'exclamationmark.circle.fill', android: import('@/assets/icons/error-rounded-fill.xml') }),
  /** 주의(외곽선 느낌표 원). 이전 Android `info`(i)는 뜻이 달랐다. */
  caution: Icon.select({ ios: 'exclamationmark.circle', android: import('@/assets/icons/error-rounded.xml') }),
  lock: Icon.select({ ios: 'lock', android: import('@/assets/icons/lock-rounded.xml') }),
  lockReset: Icon.select({ ios: 'lock.rotation', android: import('@/assets/icons/lock-reset-rounded.xml') }),
  shieldLock: Icon.select({ ios: 'lock.shield', android: import('@/assets/icons/shield-lock-rounded.xml') }),
  insecureDevice: Icon.select({ ios: 'exclamationmark.shield', android: import('@/assets/icons/gpp-maybe-rounded.xml') }),
  accountSuspended: Icon.select({
    ios: 'person.crop.circle.badge.exclamationmark',
    android: import('@/assets/icons/person-off-rounded.xml'),
  }),
  maintenance: Icon.select({ ios: 'wrench.and.screwdriver', android: import('@/assets/icons/build-rounded.xml') }),

  // 홈 콘텐츠 아이콘(범주 색 배지 `IconBadge` 안): 채운 모양(iOS `.fill`이 있는 것, Android Rounded fill)으로 옅은 배지 위에서 또렷하게.
  paymentFailed: Icon.select({
    ios: 'creditcard.trianglebadge.exclamationmark',
    android: import('@/assets/icons/credit-card-off-rounded-fill.xml'),
  }),
  /** 선지급(정산금 미리 받기). 지폐 = 돈을 받는다는 뜻. */
  advancePayout: Icon.select({ ios: 'banknote.fill', android: import('@/assets/icons/payments-rounded-fill.xml') }),
  /** 홈 확인할 일: 미입금·지급보류(정산이 멈춘 건). */
  payoutHold: Icon.select({ ios: 'pause.circle.fill', android: import('@/assets/icons/pause-circle-rounded-fill.xml') }),
  /** 홈 바로가기: 부가세 신고 기한. */
  taxDeadline: Icon.select({ ios: 'calendar.badge.clock', android: import('@/assets/icons/event-rounded-fill.xml') }),
  /** 처리 중인 취소 요청("확인할 일" 행). 되돌리기 화살표 = 결제 취소. */
  cancelRequest: Icon.select({ ios: 'arrow.uturn.backward', android: import('@/assets/icons/undo-rounded.xml') }),
  /** 홈 확인할 일: 가맹점 상태 확인 필요. */
  storeStatus: Icon.select({ ios: 'storefront.fill', android: import('@/assets/icons/storefront-rounded-fill.xml') }),
  /** 홈 확인할 일 빈 상태 줄: 할 일이 없음. */
  emptyTodo: Icon.select({ ios: 'checkmark.circle', android: import('@/assets/icons/check-circle-rounded.xml') }),

  // 홈 바로가기(웹 거래 탭 화면)
  paymentRequest: Icon.select({ ios: 'paperplane.fill', android: import('@/assets/icons/send-rounded-fill.xml') }),
  cashReceipt: Icon.select({ ios: 'doc.text.fill', android: import('@/assets/icons/description-rounded-fill.xml') }),

  // 세션·기기
  /** 등록 기기 변경(이 기기로 옮기기). Android M3 `send_to_mobile`(이전 `upload`는 파일 올리기로 읽혔다). */
  deviceTransfer: Icon.select({ ios: 'iphone.and.arrow.forward', android: import('@/assets/icons/send-to-mobile-rounded.xml') }),
  sessionReplaced: Icon.select({ ios: 'iphone.and.arrow.forward', android: import('@/assets/icons/devices-rounded.xml') }),
  sessionExpired: Icon.select({ ios: 'clock', android: import('@/assets/icons/schedule-rounded.xml') }),

  // 고객센터 연락
  /** 전화 상담. iOS HIG 외곽선 수화기, Android M3 `call`. */
  phone: Icon.select({ ios: 'phone', android: import('@/assets/icons/call-rounded.xml') }),
  /**
   * 카카오톡 말풍선(노란 원 배지 안의 글리프, `SupportContactButtons`). Android는 Kakao 마크(`channel-kakao.svg`)의
   * 말풍선 경로를 옮긴 벡터, iOS는 같은 모양의 SF Symbol.
   */
  kakaoTalk: Icon.select({ ios: 'message.fill', android: import('@/assets/icons/kakao-bubble.xml') }),

  // 인증 수단
  sms: Icon.select({ ios: 'text.bubble', android: import('@/assets/icons/sms-rounded.xml') }),
  mail: Icon.select({ ios: 'envelope', android: import('@/assets/icons/mail-rounded.xml') }),
  /** OTP 앱(6자리 코드). Android M3 `pin`(이전에는 문자와 같은 sms 글리프라 구분되지 않았다). */
  totp: Icon.select({ ios: 'lock.shield', android: import('@/assets/icons/pin-rounded.xml') }),

  // 비밀번호 규칙 줄(글자와 함께 커지지 않는 고정 크기 아이콘, 2026-12-06)
  ruleOk: Icon.select({ ios: 'checkmark.circle.fill', android: import('@/assets/icons/check-circle-rounded-fill.xml') }),
  ruleFail: Icon.select({ ios: 'xmark.circle.fill', android: import('@/assets/icons/cancel-rounded-fill.xml') }),
  ruleWait: Icon.select({ ios: 'circle', android: import('@/assets/icons/circle-rounded.xml') }),
} as const;
