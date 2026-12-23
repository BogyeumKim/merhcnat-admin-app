import type { ImageSourcePropType } from 'react-native';

import alert28Regular from '@/assets/icons/alert-28-regular.xml';
import arrowClockwise20Regular from '@/assets/icons/arrow-clockwise-20-regular.xml';
import arrowDown16Filled from '@/assets/icons/arrow-down-16-filled.xml';
import arrowDownload28Filled from '@/assets/icons/arrow-download-28-filled.xml';
import arrowRight20Regular from '@/assets/icons/arrow-right-20-regular.xml';
import arrowUp16Filled from '@/assets/icons/arrow-up-16-filled.xml';
import call16Filled from '@/assets/icons/call-16-filled.xml';
import checkmark20Filled from '@/assets/icons/checkmark-20-filled.xml';
import checkmarkCircle20Filled from '@/assets/icons/checkmark-circle-20-filled.xml';
import chevronDown20Regular from '@/assets/icons/chevron-down-20-regular.xml';
import chevronLeft24Regular from '@/assets/icons/chevron-left-24-regular.xml';
import chevronRight20Regular from '@/assets/icons/chevron-right-20-regular.xml';
import chevronUp20Regular from '@/assets/icons/chevron-up-20-regular.xml';
import chevronUpDown20Regular from '@/assets/icons/chevron-up-down-20-regular.xml';
import circle20Regular from '@/assets/icons/circle-20-regular.xml';
import clock28Filled from '@/assets/icons/clock-28-filled.xml';
import dismiss24Regular from '@/assets/icons/dismiss-24-regular.xml';
import dismissCircle20Filled from '@/assets/icons/dismiss-circle-20-filled.xml';
import errorCircle20Filled from '@/assets/icons/error-circle-20-filled.xml';
import errorCircle20Regular from '@/assets/icons/error-circle-20-regular.xml';
import eye24Regular from '@/assets/icons/eye-24-regular.xml';
import eyeOff24Regular from '@/assets/icons/eye-off-24-regular.xml';
import important16Filled from '@/assets/icons/important-16-filled.xml';
import kakaoBubble from '@/assets/icons/kakao-bubble.xml';
import key24Filled from '@/assets/icons/key-24-filled.xml';
import lockClosed28Filled from '@/assets/icons/lock-closed-28-filled.xml';
import mail28Filled from '@/assets/icons/mail-28-filled.xml';
import megaphoneLoud28Filled from '@/assets/icons/megaphone-loud-28-filled.xml';
import personProhibited28Filled from '@/assets/icons/person-prohibited-28-filled.xml';
import phoneArrowRight24Filled from '@/assets/icons/phone-arrow-right-24-filled.xml';
import phoneLaptop24Filled from '@/assets/icons/phone-laptop-24-filled.xml';
import scanPerson28Filled from '@/assets/icons/scan-person-28-filled.xml';
import shieldDismiss24Filled from '@/assets/icons/shield-dismiss-24-filled.xml';
import shieldLock28Filled from '@/assets/icons/shield-lock-28-filled.xml';
import usbPlug24Filled from '@/assets/icons/usb-plug-24-filled.xml';
import wifiOff24Filled from '@/assets/icons/wifi-off-24-filled.xml';
import wrenchScrewdriver28Filled from '@/assets/icons/wrench-screwdriver-28-filled.xml';

/** 그릴 그림: Android 벡터 XML, iOS PNG data 주소. `DecorativeIcon`·`AppIcon`·`IconButton`에 그대로 넘긴다. */
export type IconSource = ImageSourcePropType | string;

/**
 * 앱의 한 색 도구·상태 아이콘(의미 이름 → 그림)을 정의하는 단일 장소. 화면/컴포넌트는 `icons.<이름>`만 쓴다(훅 `check-icon-map.sh`가 차단).
 *
 * - 두 플랫폼 모두 Microsoft Fluent System Icons(MIT, `assets/color-icons/LICENSE`)의 같은 그림이다: 선은 `regular`, 채움은 `filled`(2026-12-23).
 *   폰 기본 아이콘(SF Symbols·Material)은 쓰지 않는다. 색 있는 메뉴 아이콘은 `color-icons.ts`, 하단 탭은 `app-tabs/config/tabs.ts`.
 * - 이 파일은 Android(벡터 XML)와 타입의 기준이고, iOS는 같은 이름의 PNG를 담은 `icons.ios.ts`다. 이름을 더하면 두 파일에 함께 넣는다
 *   (`icons.test.ts`가 이름이 같은지 확인한다).
 */
export const icons = {
  // 이동·펼침
  /** 화면 뒤로 가기(커스텀 헤더). */
  back: chevronLeft24Regular,
  chevronRight: chevronRight20Regular,
  chevronUp: chevronUp20Regular,
  chevronDown: chevronDown20Regular,
  arrowRight: arrowRight20Regular,
  /** 누르면 선택 메뉴가 열리는 행의 끝 표시(설정 > 언어). */
  menuDisclosure: chevronUpDown20Regular,
  /** 선택 목록에서 고른 항목 표시(Android 드롭다운 메뉴 항목 끝. iOS 메뉴는 시스템이 체크 표시를 그린다). */
  selected: checkmark20Filled,

  // 동작
  /** 시트/화면 닫기(상단 바의 X). 입력 지우기(`clear`)와 다른 의미라 별도 이름. */
  close: dismiss24Regular,
  /** 홈 "HH:mm 기준 ↻" 새로고침(도구 아이콘, 늘 보인다). */
  refresh: arrowClockwise20Regular,
  /** 홈 상단 알림(도구 아이콘): 선 모양, 무채색(토스·SOL 상단 종). */
  notifications: alert28Regular,
  /** 입력 지우기(채운 X 원). */
  clear: dismissCircle20Filled,
  passwordShow: eye24Regular,
  passwordHide: eyeOff24Regular,

  // 알림·상태. 상태 배지(`StatusHeader`)용은 채운 모양.
  error: errorCircle20Filled,
  /** 주의(외곽선 느낌표 원). */
  caution: errorCircle20Regular,
  lock: lockClosed28Filled,
  shieldLock: shieldLock28Filled,
  insecureDevice: shieldDismiss24Filled,
  /** USB 디버깅 차단(Android만 보인다). */
  usbDebugging: usbPlug24Filled,
  accountSuspended: personProhibited28Filled,
  maintenance: wrenchScrewdriver28Filled,

  /** 홈 비교 알약: 늘었음·줄었음. */
  trendUp: arrowUp16Filled,
  trendDown: arrowDown16Filled,
  /** 공지 팝업·필수 공지. */
  notice: megaphoneLoud28Filled,

  // 세션·기기
  /** 등록 기기 변경(이 기기로 옮기기). */
  deviceTransfer: phoneArrowRight24Filled,
  /** 다른 기기에서 로그인함: 여러 기기(기기 옮기기 `deviceTransfer`와 다른 그림). */
  sessionReplaced: phoneLaptop24Filled,
  sessionExpired: clock28Filled,

  // 고객센터 연락
  /** 전화 상담(초록 원 배지 안의 글리프, `SupportContactButtons`). */
  phone: call16Filled,
  /**
   * 카카오톡 말풍선(노란 원 배지 안의 글리프, `SupportContactButtons`). Fluent가 아니라 Kakao 마크(`channel-kakao.svg`)의 말풍선 경로다.
   */
  kakaoTalk: kakaoBubble,

  // 비밀번호 규칙 줄(글자와 함께 커지지 않는 고정 크기 아이콘, 2026-12-06)
  ruleOk: checkmarkCircle20Filled,
  ruleFail: dismissCircle20Filled,
  ruleWait: circle20Regular,

  // 상태 그림(`StatusArt`)·입력 화면 배지(`IconTile`)용 채운 모양(2026-12-23)
  /** 상태 그림 오른쪽 아래 주의 표시. */
  alertMark: important16Filled,
  appUpdate: arrowDownload28Filled,
  offline: wifiOff24Filled,
  /** 생체 인증. 기기마다 얼굴·지문이 달라 한쪽만 뜻하지 않는 "사람 인식" 그림을 쓴다. */
  biometric: scanPerson28Filled,
  password: key24Filled,
  mail: mail28Filled,
} as const satisfies Record<string, IconSource>;
