import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sidePadding } from './side-padding';
import { spacing } from './spacing';

/**
 * 넓은 창으로 보는 최소 너비(dp). Material window size class의 compact/medium 경계(600)를 따른다.
 * 레이아웃은 기기 이름이 아니라 *윈도우*에 반응하므로 폴더블(iPhone Duo, Galaxy Fold),
 * 태블릿, 분할 화면, iOS 27 크기 조절 윈도우가 모두 같은 방식으로 동작한다.
 */
const WIDE_MIN_WIDTH = 600;

/**
 * 폼·시트·카드 같은 콘텐츠 컬럼의 최대 폭(좌우 여백 포함, dp). 넓은 창에서는 이 폭으로 가운데 정렬한다.
 * 펼친 폴더블에서 입력창·버튼이 창 끝까지 늘어나거나 한쪽으로 쏠리지 않게 하는 단일 기준값이다.
 */
const CONTENT_MAX_WIDTH = 528;

/**
 * 대시보드형 카드 화면(홈)이 두 칸일 때 전체 최대 폭(dp, 좌우 여백 포함). 2/3 + 1/3 두 칸(supporting pane)에서 넓은 칸이 차트·목록을
 * 읽기 좋은 폭(약 770)이 되고 큰 태블릿·외부 화면에서 카드가 한없이 넓어지지 않는 값(2026-12-03, Shopify 관리자 본문 최대 폭과 비슷한 1200).
 * 근거: `docs/architecture/responsive-ui.md` "대시보드 칸 수".
 */
const DASHBOARD_MAX_WIDTH = 1200;
/**
 * 로그인·인증·차단 화면 두 칸(`PlainFormScreen`, 같은 폭 두 칸)의 전체 최대 폭: 한 칸 ≈ 한 컬럼 폼 폭(`CONTENT_MAX_WIDTH`)이 되게 두 배.
 */
export const FORM_PANES_MAX_WIDTH = CONTENT_MAX_WIDTH * 2;
/** Material window size class expanded의 최소 창 폭(dp). 600–839는 medium, 그 아래는 compact. */
const EXPANDED_MIN_WIDTH = 840;

/** Material window size class(창 폭 기준). 칸 수가 아니라 칸 비율 같은 배치 데이터를 고르는 키로 쓴다. */
export type WindowWidthClass = 'compact' | 'medium' | 'expanded';

/** 본문 컬럼의 최대 폭 종류: 폼·시트·목록(`form`, 한 컬럼)과 대시보드 카드 화면(`dashboard`, 넓은 창에서 두 칸). */
export type ContentWidth = 'form' | 'dashboard';
export const CONTENT_WIDTHS: Record<ContentWidth, number> = { form: CONTENT_MAX_WIDTH, dashboard: DASHBOARD_MAX_WIDTH };
/** 대시보드가 넓은 창에서 쓰는 칸 수. 근거: `docs/architecture/responsive-ui.md` "대시보드 칸 수". */
const DASHBOARD_WIDE_COLUMNS = 2;
/**
 * 로그인·인증·차단 화면(`PlainFormScreen` 계열)이 넓은 창에서 쓰는 칸 수: 왼쪽 안내(브랜드·상태), 오른쪽 폼·버튼 (2026-12-01 사용자 결정).
 * 두 칸 전체 최대 폭은 대시보드와 같은 `DASHBOARD_MAX_WIDTH`(한 칸 ≈ 한 컬럼 폼 폭). 근거: `docs/architecture/responsive-ui.md` "로그인·차단 화면 두 칸".
 */
const FORM_WIDE_PANES = 2;

/**
 * Android 폼 시트(M3 바텀 시트)의 최대 폭(dp). 창이 이보다 넓으면(펼친 폴더블, 태블릿) 시트를 이 폭으로 가운데 띄운다.
 * Material 3 `BottomSheetDefaults.SheetMaxWidth`(640dp)와 같다. iOS는 네이티브 page sheet가 알아서 가운데 카드로 띄운다.
 */
export const SHEET_MAX_WIDTH = 640;
/**
 * 전체 높이 폼 시트 위쪽 여백(dp, 창 맨 위에서 시트 위 끝까지). 시트가 화면 끝까지 올라오지 않고 뒤 화면이 보이게 남긴다.
 * Material 3 바텀 시트 사양: 위 여백 72dp, 창이 640dp보다 넓으면 56dp. iOS도 같은 값을 쓴다(`fullSheetDetent`).
 */
const SHEET_TOP_GAP = { compact: 72, wide: 56 } as const;
/** 모든 폼 시트의 위쪽 둥근 모서리(dp). 네이티브 `sheetCornerRadius`와 Android 가운데 시트 카드가 같은 값을 쓴다. */
export const SHEET_CORNER_RADIUS = 28;

/**
 * 부분 높이 폼 시트(창 높이의 약 70%)에 인증 단계(머리 + 카드 3개 + 링크 + 하단 버튼)가 스크롤 없이 들어가는 최소 창 높이(dp).
 * 일반 휴대폰 세로(약 800dp 이상)는 넘고, 펼친 iPhone Duo 가로(669pt)·접힌 Duo(678pt)·휴대폰 가로·분할 화면은 못 미친다.
 */
const PARTIAL_SHEET_MIN_HEIGHT = 760;
/**
 * iOS 폼의 하단 `footer`를 키보드 위에 고정해 두는 최소 창 높이(pt). 이보다 낮은 창(펼친 iPhone Duo 669pt·접힌 Duo 678pt,
 * iPhone SE 667pt, 휴대폰 가로, 분할 화면)에서는 `footer`를 스크롤 맨 끝에 둔다(`NativeFormScroll` iOS).
 * 이유: iOS는 포커스된 입력란을 키보드 위 끝 기준으로만 보이게 스크롤하고, 스크롤 뷰와 키보드 사이에 고정된 `footer`는 계산에 넣지 않는다.
 * 낮은 창에서는 키보드 + 고정 `footer`가 남기는 스크롤 높이가 폼보다 작아, 포커스된 칸이 `footer` 뒤에 가려졌다(펼친 Duo 비밀번호 칸 절반, 실측).
 * SwiftUI 표준 해법인 `safeAreaInset(edge: .bottom)`은 `@expo/ui` 58에 없다. Android는 전체 화면 폼(`PlainFormScreen`)만 같은 규칙을 쓰고
 * (펼친 Galaxy Fold 616dp에서 포커스된 칸이 고정 버튼 뒤에 절반 가려짐, 2026-12-01 실측) 폼 시트는 고정을 유지한다.
 */
export const PINNED_FOOTER_MIN_HEIGHT = PARTIAL_SHEET_MIN_HEIGHT;
/** 이 이상의 시스템 글꼴 배율에서는 부분 높이 시트에 내용이 들어가지 않는다. */
const PARTIAL_SHEET_MAX_FONT_SCALE = 1.3;
/**
 * 손쉬운 사용 글꼴로 보는 배율(iOS AX1 약 1.65부터, Android 1.8·2.0). 이 이상이면 하단 버튼 라벨이 두세 줄로 커져
 * 나란한 버튼은 글자가 잘리고(접힌 iPhone Duo AX5에서 "카카오톡…" 실측), 시트 위 여백까지 두면 스크롤 본문이 몇 줄밖에 남지 않았다.
 */
const LARGE_TEXT_FONT_SCALE = 1.6;
/** iOS large detent 시트의 위 끝 = 창 위 safe area + 이 값(pt, 대략). 위 인셋이 0인 펼친·접힌 iPhone Duo 실측 약 8pt. */
export const IOS_LARGE_DETENT_TOP = 10;

export function useWindowLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  const { top } = useSafeAreaInsets();

  /** 펼친 폴더블, 태블릿, 넓은 창(Material medium 이상): 콘텐츠를 `CONTENT_MAX_WIDTH`로 가운데 둔다. */
  const isWide = width >= WIDE_MIN_WIDTH;
  /** 세로 공간이 매우 적을 때(휴대폰 가로, 분할 화면): 장식 요소를 줄인다. */
  const isShort = height < 520;

  /**
   * 폼 시트를 부분 높이 대신 전체 높이(detent `[1]`)로 띄워야 하는 창: 창이 낮거나(펼친 폴더블: Duo 951×669pt·Fold 816×616dp,
   * 휴대폰 가로, 분할 화면), 글꼴이 커서 부분 높이에서는 하단 버튼 뒤로 내용이 가려지는 경우. 휴대폰 세로 기본 글꼴은 그대로 부분 높이.
   */
  const prefersFullSheet = height < PARTIAL_SHEET_MIN_HEIGHT || fontScale >= PARTIAL_SHEET_MAX_FONT_SCALE;

  /** 손쉬운 사용 글꼴 크기(`LARGE_TEXT_FONT_SCALE` 이상): 가로로 나란한 버튼은 세로로 쌓고, 시트 위 여백을 없애고, 대시보드를 한 칸으로 둔다. */
  const isLargeText = fontScale >= LARGE_TEXT_FONT_SCALE;
  /** 창 폭 클래스: compact(< 600) · medium(600–839, 펼친 Fold 816dp) · expanded(≥ 840, 펼친 Duo 951pt·태블릿 가로). */
  const widthClass: WindowWidthClass = width >= EXPANDED_MIN_WIDTH ? 'expanded' : isWide ? 'medium' : 'compact';
  /**
   * 대시보드형 카드 화면(홈)의 칸 수: 넓은 창(≥ 600, medium·expanded)이고 낮은 창(`isShort`)이 아니고 손쉬운 사용 글꼴(`isLargeText`)이
   * 아니면 2칸, 아니면 1칸. 두 칸의 폭 비율은 화면의 배치 데이터가 `widthClass`로 고른다(홈: medium 1:1, expanded 2:1).
   * 폼·시트·목록은 칸 수와 상관없이 늘 한 컬럼이다.
   */
  // 높이 < 520이면 1칸(2026-12-06): Android 창 크기 클래스·Jetcaster `calculateScaffoldDirective`는 창 높이가 compact면 한 칸. 회전 허용이라 휴대폰 가로(약 390)가 2칸이었다
  // 손쉬운 사용 글꼴이면 1칸(2026-12-07, 이전 "글꼴 배율 무관"을 대체): HIG는 접근성 크기에서 나란한 배치를 쌓고 M3는 리플로한다. 기준은 `isLargeText`(1.6)로
  // iOS 접근성 범주(AX1 RN fontScale 약 1.79, 가장 큰 일반 크기 xxxLarge 1.35)와 Android 1.8·2.0을 가른다. 펼친 Duo AX에서 1/3 칸이 몇 글자 폭이 됐다
  const dashboardColumns = isWide && !isShort && !isLargeText ? DASHBOARD_WIDE_COLUMNS : 1;
  /**
   * 로그인·인증·차단 화면의 칸 수(`PlainFormScreen`): 넓은 창이면 2칸, 단 높이가 520 미만(휴대폰 가로, 분할 화면)이면 1칸:
   * 두 칸이면 왼쪽 안내와 오른쪽 폼이 각각 따로 스크롤될 만큼 낮다(Android 문서도 높이가 낮으면 두 칸이 실용적이지 않다고 본다).
   * 글꼴 배율은 보지 않는다(대시보드와 같음, 2026-12-06).
   */
  const formPanes = isWide && !isShort ? FORM_WIDE_PANES : 1;
  /** 페이지 좌우 여백(dp): Material 3 창 크기 클래스 여백(compact 16, medium 이상 24). 웹 탭 `--gutter`와 같은 기준이라 탭을 오가도 가장자리가 같다. */
  const gutter = isWide ? spacing.lg : spacing.md;
  /**
   * 전체 높이 시트의 위쪽 여백(dp). 0인 경우: 매우 낮은 창(`isShort`: 휴대폰 가로, 분할 화면. iOS도 compact height에서는 시트를
   * 전체 화면으로 띄운다)과 손쉬운 사용 글꼴(`isLargeText`). 둘 다 여백보다 내용이 보이는 높이가 우선이다.
   */
  const sheetTopGap =
    isShort || isLargeText ? 0 : width > SHEET_MAX_WIDTH ? SHEET_TOP_GAP.wide : SHEET_TOP_GAP.compact;
  /**
   * `prefersFullSheet`일 때 쓰는 가장 큰 detent(시트 최대 높이 비율). 배열이 아니라 숫자로 준다(렌더마다 새 배열이면 `setOptions` effect가 반복된다).
   * - iOS: 비율은 large detent 높이 기준이다. large detent 위 끝은 위 safe area + 약 10pt(`IOS_LARGE_DETENT_TOP`)라,
   *   위쪽 상태 표시줄이 있는 휴대폰은 이미 여백보다 낮아 1이고, 위 인셋이 0인 창(iPhone Duo 접힘·펼침, 상태 표시줄이 옆에 있음)은
   *   창 맨 위 약 8pt까지 올라오므로(실측) 위 여백만큼 줄인 비율이 된다.
   * - Android: 1. 부분 detent는 `footer`가 화면 밖에 놓이므로 네이티브 시트는 전체 높이로 두고 `SheetSurface` 카드가 위 여백을 그린다.
   */
  const largeDetentTop = top + IOS_LARGE_DETENT_TOP;
  const fullSheetDetent =
    process.env.EXPO_OS === 'ios' && sheetTopGap > largeDetentTop
      ? Math.floor(((height - sheetTopGap) / (height - largeDetentTop)) * 100) / 100
      : 1;

  return {
    width,
    height,
    fontScale,
    isWide,
    widthClass,
    isShort,
    isLargeText,
    dashboardColumns,
    formPanes,
    gutter,
    prefersFullSheet,
    sheetTopGap,
    fullSheetDetent,
  };
}

/**
 * 화면 셸의 좌우 패딩: safe area를 최소값으로 두고, 최대 폭 `contentMaxWidth`(좌우 여백 포함, 셸이 실제로 쓰는 값) 콘텐츠가
 * 화면 가운데에 올 여유가 있으면 작은 인셋 쪽을 더 민다(`sidePadding`). 펼친 iPhone Duo(한쪽 띠 84pt)는 가운데, 접힌 Duo는 빈 쪽 폭을 버리지 않는다.
 */
export function useSidePadding(contentMaxWidth: number) {
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  return sidePadding(width, left, right, contentMaxWidth);
}
