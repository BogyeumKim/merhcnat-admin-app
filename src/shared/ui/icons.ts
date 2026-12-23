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
  chevronRight: Icon.select({ ios: 'chevron.right', android: import('@/assets/icons/chevron-right-rounded.xml') }),
  chevronUp: Icon.select({ ios: 'chevron.up', android: import('@/assets/icons/keyboard-arrow-up-rounded.xml') }),
  chevronDown: Icon.select({ ios: 'chevron.down', android: import('@/assets/icons/keyboard-arrow-down-rounded.xml') }),
  arrowRight: Icon.select({ ios: 'arrow.right', android: import('@/assets/icons/arrow-forward-rounded.xml') }),
  /** 누르면 선택 메뉴가 열리는 행의 끝 표시(설정 > 언어). iOS 메뉴 피커의 위아래 chevron, Android M3 드롭다운 화살표. */
  menuDisclosure: Icon.select({ ios: 'chevron.up.chevron.down', android: import('@/assets/icons/arrow-drop-down-rounded.xml') }),
  /** 선택 목록에서 고른 항목 표시(Android 드롭다운 메뉴 항목 끝. iOS 메뉴는 시스템이 체크 표시를 그린다). */
  selected: Icon.select({ ios: 'checkmark', android: import('@/assets/icons/check-rounded.xml') }),

  // 동작
  /** 시트/화면 닫기(상단 바의 X). 입력 지우기(`clear`)와 다른 의미라 별도 이름. */
  close: Icon.select({ ios: 'xmark', android: import('@/assets/icons/close-rounded.xml') }),
  /** 홈 "HH:mm 기준 ↻" 새로고침(도구 아이콘, 늘 보인다). */
  refresh: Icon.select({ ios: 'arrow.clockwise', android: import('@/assets/icons/refresh-rounded.xml') }),
  /** 홈 상단 알림(도구 아이콘): 채운 모양(iOS `.fill`, Android Rounded fill). 토스·SOL·당근 상단 바처럼 무채색으로 그린다. */
  notifications: Icon.select({ ios: 'bell.fill', android: import('@/assets/icons/notifications-rounded-fill.xml') }),
  /** 입력 지우기(채운 X 원, Android Rounded fill). */
  clear: Icon.select({ ios: 'xmark.circle.fill', android: import('@/assets/icons/cancel-rounded-fill.xml') }),
  passwordShow: Icon.select({ ios: 'eye', android: import('@/assets/icons/visibility-rounded.xml') }),
  passwordHide: Icon.select({ ios: 'eye.slash', android: import('@/assets/icons/visibility-off-rounded.xml') }),

  // 알림·상태(Android는 Material Symbols Rounded, 2026-12-06). 상태 배지(`StatusHeader`)용은 채운 모양(iOS `.fill`, Android Rounded fill).
  error: Icon.select({ ios: 'exclamationmark.circle.fill', android: import('@/assets/icons/error-rounded-fill.xml') }),
  /** 주의(외곽선 느낌표 원). 이전 Android `info`(i)는 뜻이 달랐다. */
  caution: Icon.select({ ios: 'exclamationmark.circle', android: import('@/assets/icons/error-rounded.xml') }),
  lock: Icon.select({ ios: 'lock.fill', android: import('@/assets/icons/lock-rounded-fill.xml') }),
  shieldLock: Icon.select({ ios: 'lock.shield.fill', android: import('@/assets/icons/shield-lock-rounded-fill.xml') }),
  insecureDevice: Icon.select({ ios: 'shield.slash.fill', android: import('@/assets/icons/remove-moderator-rounded-fill.xml') }),
  /** USB 디버깅 차단(Android만 보인다). */
  usbDebugging: Icon.select({ ios: 'cable.connector', android: import('@/assets/icons/usb-rounded-fill.xml') }),
  accountSuspended: Icon.select({
    ios: 'person.crop.circle.fill',
    android: import('@/assets/icons/person-off-rounded-fill.xml'),
  }),
  maintenance: Icon.select({ ios: 'wrench.and.screwdriver.fill', android: import('@/assets/icons/build-rounded-fill.xml') }),

  // 홈 콘텐츠 아이콘(범주 색 배지 `IconBadge` 안): 채운 모양(iOS `.fill`이 있는 것, Android Rounded fill)으로 옅은 배지 위에서 또렷하게.
  paymentFailed: Icon.select({
    ios: 'creditcard.trianglebadge.exclamationmark',
    android: import('@/assets/icons/credit-card-off-rounded-fill.xml'),
  }),
  /** 홈 확인할 일: 미입금·지급보류(정산이 멈춘 건). */
  payoutHold: Icon.select({ ios: 'pause.circle.fill', android: import('@/assets/icons/pause-circle-rounded-fill.xml') }),
  /** 처리 중인 취소 요청("확인할 일" 행). 되돌리기 화살표 = 결제 취소. */
  cancelRequest: Icon.select({ ios: 'arrow.uturn.backward', android: import('@/assets/icons/undo-rounded.xml') }),
  /** 홈 확인할 일: 가맹점 상태 확인 필요. */
  storeStatus: Icon.select({ ios: 'storefront.fill', android: import('@/assets/icons/storefront-rounded-fill.xml') }),
  /** 홈 확인할 일 빈 상태 배지: 할 일이 없음. */
  emptyTodo: Icon.select({ ios: 'checkmark.circle.fill', android: import('@/assets/icons/check-circle-rounded-fill.xml') }),

  /** 홈 비교 알약: 늘었음·줄었음. */
  trendUp: Icon.select({ ios: 'arrow.up', android: import('@/assets/icons/arrow-upward-rounded-fill.xml') }),
  trendDown: Icon.select({ ios: 'arrow.down', android: import('@/assets/icons/arrow-downward-rounded-fill.xml') }),
  /** 공지: 홈 배너, 공지 팝업·필수 공지. */
  notice: Icon.select({ ios: 'megaphone.fill', android: import('@/assets/icons/campaign-rounded-fill.xml') }),

  // 홈 바로가기(웹 화면 이름과 같은 뜻의 그림)
  transactions: Icon.select({ ios: 'list.bullet.rectangle.fill', android: import('@/assets/icons/receipt-long-rounded-fill.xml') }),
  settlementCalendar: Icon.select({ ios: 'calendar', android: import('@/assets/icons/calendar-month-rounded-fill.xml') }),
  salesReport: Icon.select({ ios: 'chart.bar.fill', android: import('@/assets/icons/bar-chart-rounded-fill.xml') }),
  depositReport: Icon.select({ ios: 'banknote.fill', android: import('@/assets/icons/payments-rounded-fill.xml') }),
  vatReport: Icon.select({ ios: 'building.columns.fill', android: import('@/assets/icons/account-balance-rounded-fill.xml') }),
  documents: Icon.select({ ios: 'folder.fill', android: import('@/assets/icons/folder-open-rounded-fill.xml') }),
  faq: Icon.select({ ios: 'questionmark.circle.fill', android: import('@/assets/icons/help-rounded-fill.xml') }),

  // 세션·기기
  /** 등록 기기 변경(이 기기로 옮기기). Android M3 `send_to_mobile`(이전 `upload`는 파일 올리기로 읽혔다). */
  deviceTransfer: Icon.select({ ios: 'iphone.and.arrow.forward', android: import('@/assets/icons/send-to-mobile-rounded-fill.xml') }),
  /** 다른 기기에서 로그인함: 여러 기기(기기 옮기기 `deviceTransfer`와 다른 그림). iOS에는 채운 모양이 없다. */
  sessionReplaced: Icon.select({ ios: 'laptopcomputer.and.iphone', android: import('@/assets/icons/devices-rounded-fill.xml') }),
  sessionExpired: Icon.select({ ios: 'clock.fill', android: import('@/assets/icons/schedule-rounded-fill.xml') }),

  // 고객센터 연락
  /** 전화 상담. iOS HIG 외곽선 수화기, Android M3 `call`. */
  phone: Icon.select({ ios: 'phone', android: import('@/assets/icons/call-rounded.xml') }),
  /**
   * 카카오톡 말풍선(노란 원 배지 안의 글리프, `SupportContactButtons`). Android는 Kakao 마크(`channel-kakao.svg`)의
   * 말풍선 경로를 옮긴 벡터, iOS는 같은 모양의 SF Symbol.
   */
  kakaoTalk: Icon.select({ ios: 'message.fill', android: import('@/assets/icons/kakao-bubble.xml') }),

  // 비밀번호 규칙 줄(글자와 함께 커지지 않는 고정 크기 아이콘, 2026-12-06)
  ruleOk: Icon.select({ ios: 'checkmark.circle.fill', android: import('@/assets/icons/check-circle-rounded-fill.xml') }),
  ruleFail: Icon.select({ ios: 'xmark.circle.fill', android: import('@/assets/icons/cancel-rounded-fill.xml') }),
  ruleWait: Icon.select({ ios: 'circle', android: import('@/assets/icons/circle-rounded.xml') }),

  // 상태 그림(`StatusArt`)·범주 색 배지(`IconTile`)용 채운 모양(2026-12-23)
  /** 상태 그림 오른쪽 아래 주의 표시. */
  alertMark: Icon.select({ ios: 'exclamationmark', android: import('@/assets/icons/priority-high-rounded-fill.xml') }),
  appUpdate: Icon.select({ ios: 'arrow.down.app.fill', android: import('@/assets/icons/system-update-rounded-fill.xml') }),
  offline: Icon.select({ ios: 'wifi.slash', android: import('@/assets/icons/wifi-off-rounded-fill.xml') }),
  /**
   * 생체 인증. iOS는 기기마다 Face ID·Touch ID가 달라(iPhone Duo는 Touch ID) 한쪽을 뜻하는 기호 대신 "사람 + 열쇠"를 쓴다.
   * Android는 지문이 생체 인증 전체의 관례 그림이다.
   */
  biometric: Icon.select({ ios: 'person.badge.key.fill', android: import('@/assets/icons/fingerprint-rounded-fill.xml') }),
  language: Icon.select({ ios: 'globe', android: import('@/assets/icons/language-rounded-fill.xml') }),
  hideAmounts: Icon.select({ ios: 'eye.slash.fill', android: import('@/assets/icons/visibility-off-rounded-fill.xml') }),
  password: Icon.select({ ios: 'key.fill', android: import('@/assets/icons/key-rounded-fill.xml') }),
  appInfo: Icon.select({ ios: 'info.circle.fill', android: import('@/assets/icons/info-rounded-fill.xml') }),
  signOut: Icon.select({ ios: 'rectangle.portrait.and.arrow.right', android: import('@/assets/icons/logout-rounded-fill.xml') }),
  userId: Icon.select({ ios: 'person.text.rectangle.fill', android: import('@/assets/icons/badge-rounded-fill.xml') }),
  device: Icon.select({ ios: 'iphone', android: import('@/assets/icons/smartphone-rounded-fill.xml') }),
  signUp: Icon.select({ ios: 'person.badge.plus', android: import('@/assets/icons/person-add-rounded-fill.xml') }),
  // 인증 수단
  sms: Icon.select({ ios: 'text.bubble.fill', android: import('@/assets/icons/sms-rounded-fill.xml') }),
  mail: Icon.select({ ios: 'envelope.fill', android: import('@/assets/icons/mail-rounded-fill.xml') }),
  /** OTP 앱(6자리 코드). 두 플랫폼 모두 "가린 숫자 칸" 그림. 본인 확인 방패(`shieldLock`)와 다르다. */
  totp: Icon.select({ ios: 'ellipsis.rectangle.fill', android: import('@/assets/icons/pin-rounded-fill.xml') }),
} as const;
