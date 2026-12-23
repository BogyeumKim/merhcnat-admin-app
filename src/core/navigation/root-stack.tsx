import { useRootNavigationState, type NativeStackNavigationOptions } from 'expo-router';
import { getFocusedRouteNameFromRoute } from 'expo-router/react-navigation';
import { Stack } from 'expo-router/stack';

import { useIsSignedIn, useSessionEndedRedirect } from '@/features/auth';
import { usePushTapNavigation } from '@/features/web-tabs';
import { useTranslation } from '@/shared/i18n';
import { SHEET_CORNER_RADIUS, SHEET_DETENTS, useNativeColors, useWindowLayout } from '@/shared/theme';

import { tabLabelKey } from './app-tabs';
import { useTrackCurrentPath } from './current-path';
import { HEADER_BACK } from './header-back';

/**
 * 모든 form sheet 공통: 둥근 모서리 28, 불투명 배경(iOS 26은 투명 시트를 Liquid Glass로 그려 뒤 화면이 글자 뒤로 비친다).
 * 그래버: 지금의 시트(verify, login-help, notice-popup)는 모두 아래로 끌어 닫히므로 보인다. 닫을 수 없는 시트를 만들면 `false`로 덮는다.
 * iOS는 네이티브 그래버. Android는 react-native-screens 4.30.1이 이 값을 그리지 않아 시트 내용이 `SheetGrabber`(`SheetFormScreen grabber`)를 그린다.
 * 시트는 `openSheet()`(`shared/lib/open-sheet`)로만 연다: 포커스된 입력란을 먼저 블러해 닫힐 때 키보드가 되살아나지 않게 한다.
 *
 * `floating`(Android 전체): 네이티브 시트(react-native-screens 4.30.1, CoordinatorLayout + BottomSheetBehavior)는 항상 창 전체 폭이고
 * 최대 폭·위 여백 옵션이 없다. 그래서 네이티브 시트를 투명·그림자 없이 두고 시트 내용의 `SheetSurface`가 M3 바텀 시트 카드
 * (최대 640dp 가운데, 전체 높이 시트는 창 맨 위에서 `SHEET_TOP_GAP`만큼 띄움)를 그린다. 카드 바깥(양옆, 위)으로 스크림이 비친다.
 * 창 폭과 상관없이 항상 투명이라, 시트를 연 채로 접기/펼치기해도 네이티브 배경이 남지 않는다(배경 tint·elevation은 생성 때 한 번만 읽힌다).
 */
function sheetOptions(
  background: string,
  detents: NativeStackNavigationOptions['sheetAllowedDetents'],
  floating: boolean,
): NativeStackNavigationOptions {
  return {
    presentation: 'formSheet',
    sheetGrabberVisible: true,
    sheetCornerRadius: SHEET_CORNER_RADIUS,
    sheetAllowedDetents: detents,
    contentStyle: { backgroundColor: floating ? 'transparent' : background },
    ...(floating ? { sheetElevation: 0 } : null),
  };
}

/**
 * `verify`는 2차 인증 단계로, 로그인 화면 위에 뜨는 시트다. 아래로 드래그, 취소 탭, Android 뒤로가기 제스처로 닫으며,
 * 화면이 제거될 때마다 진행 중이던 인증 요청을 정리한다.
 * 낮은 창(펼친 폴더블 가로 등)·분할 창·큰 글꼴은 최대 높이(`useWindowLayout().prefersFullSheet`). 단계별 값은 `useVerifyFlow`가 덮어쓴다.
 * 최대 높이(`fullDetent`)도 창 맨 위까지 올라가지 않는다: iOS 넓은 창은 1보다 작은 비율, 그 외 1(`useWindowLayout().fullSheetDetent`).
 */
const verifySheetOptions = (background: string, full: boolean, fullDetent: number, floating: boolean) =>
  sheetOptions(background, full ? [fullDetent] : SHEET_DETENTS.verify, floating);

/** "로그인이 안 되나요?": 답변이 길어 최대 높이로 띄우는 같은 모양의 시트(값은 `SHEET_DETENTS.help`). */
const helpSheetOptions = (background: string, full: boolean, fullDetent: number, floating: boolean) =>
  sheetOptions(background, full ? [fullDetent] : SHEET_DETENTS.help, floating);

/** 로그인 공지·생체 인증 등록 제안: 탭 화면 위에 내용 높이만큼만 뜨는 바텀 시트 (iOS/Android 모두 부분 높이). */
const noticeSheetOptions = (background: string, floating: boolean) => sheetOptions(background, 'fitToContents', floating);

/** 전체 화면 차단 화면(점검, 필수 업데이트, 보안 위험 기기): 닫을 수 없고 페이드로 덮는다. */
const BLOCKING_SCREEN: NativeStackNavigationOptions = { presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' };
/**
 * 계정 안내(잠김, 정지): 차단 화면과 같은 전체 화면(헤더·그래버 없음)이지만 앱이 아니라 계정 단위라 로그인 화면으로 돌아갈 수 있다.
 * 모달이 아니라 일반 스택 화면(`card`)인 이유: iOS `fullScreenModal`은 스와이프로 닫히지 않고, `modal`(page sheet)은 아래로 끌어
 * 닫는 시트처럼 보이는데 막아 두면 HIG(시트는 스와이프로 닫힘, 크기 조절 시트는 그래버)와 어긋났다. `card`는 iOS/Android 모두
 * 창 전체를 덮고, 아래에 로그인 화면이 있으면(로그인 전 잠김) iOS 뒤로 스와이프로 돌아간다. Android 뒤로가기와 [로그인 화면으로]는
 * 화면 훅(`useAccountNoticeActions`)이 로그인 화면으로 보낸다(안내가 스택의 유일한 화면이어도 앱을 끝내지 않음).
 */
const ACCOUNT_NOTICE: NativeStackNavigationOptions = { presentation: 'card', gestureEnabled: true };
const NO_GESTURE: NativeStackNavigationOptions = { gestureEnabled: false };
/** 필수 공지: 뒤 화면 위에 투명하게 뜨는 가운데 다이얼로그. 스와이프로 닫히지 않고 [확인]으로만 닫힌다(뒤로가기는 화면 훅이 막음). */
const REQUIRED_NOTICE: NativeStackNavigationOptions = { presentation: 'transparentModal', animation: 'fade', gestureEnabled: false };
/**
 * 상태 표시줄 글자/아이콘은 색 모드를 따른다(밝은 배경에 어두운 아이콘). 지정하지 않으면 Android는 react-native-screens 기본값
 * `light`(흰 아이콘)라 밝은 화면에서 보이지 않았다. iOS는 `UIViewControllerBasedStatusBarAppearance=true`라 RN `StatusBar`가 아니라
 * 화면(뷰 컨트롤러) 옵션이 결정한다. 루트 스택의 모든 화면(시트, NativeTabs를 담은 `(tabs)` 포함)이 이 기본값을 물려받는다.
 */
function screenDefaults({ scheme, canvas, text }: ReturnType<typeof useNativeColors>): NativeStackNavigationOptions {
  return {
    headerShown: false,
    ...HEADER_BACK,
    // 머리말은 페이지와 같은 바탕, 화살표는 글자색, 경계 그림자 없음(토스·SOL·당근 설정). 바탕이 다른 화면만 `headerStyle`을 바꾼다.
    headerStyle: { backgroundColor: canvas },
    headerTintColor: text,
    headerShadowVisible: false,
    statusBarStyle: scheme === 'dark' ? 'light' : 'dark',
  };
}

type StateLike = { routes: readonly { name: string; key?: string; params?: object; state?: StateLike }[] };

/** 중첩된 내비게이션 상태에서 이름이 같은 첫 라우트(깊이 우선). */
function findRoute(state: StateLike, name: string): StateLike['routes'][number] | undefined {
  for (const route of state.routes) {
    if (route.name === name) return route;
    const nested = route.state ? findRoute(route.state, name) : undefined;
    if (nested) return nested;
  }
  return undefined;
}

export function RootNavigator() {
  const { t } = useTranslation();
  useSessionEndedRedirect();
  useTrackCurrentPath();
  usePushTapNavigation();
  const isSignedIn = useIsSignedIn();
  const colors = useNativeColors();
  const { sheet } = colors;
  // 접힌 Duo는 머리말이 창 맨 위에서 14pt 아래부터 칠해져, 화면 바탕도 페이지와 같게 둔다(흰 띠가 보였다, 2026-12-23 실측).
  const canvasPage: NativeStackNavigationOptions = { contentStyle: { backgroundColor: colors.canvas } };
  const { prefersFullSheet, fullSheetDetent } = useWindowLayout();
  // Android: 시트 모양(폭, 위 여백)은 `SheetSurface` 카드가 그린다(`sheetOptions`). iOS는 네이티브 시트.
  const floatingSheet = process.env.EXPO_OS === 'android';
  // 옵션 함수 안의 `navigation.getState()`는 렌더 중 호출이라 경고가 난다. 루트 상태는 expo-router 훅으로 구독한다
  // (컨테이너 상태라 이 스택은 expo-router 내부 루트 아래에 있어 이름으로 찾아 내려간다).
  const tabsRoute = findRoute(useRootNavigationState(), '(tabs)');
  const tabsTitle = t(tabLabelKey(tabsRoute ? getFocusedRouteNameFromRoute(tabsRoute) : undefined));

  return (
    <Stack screenOptions={screenDefaults(colors)}>
      <Stack.Protected guard={isSignedIn}>
        {/*
          헤더는 숨기지만 제목은 필요하다: iOS 뒤로 버튼(설정, 기능 화면)과 길게 눌러 여는 뒤로 메뉴가 이전 화면 제목을 쓴다.
          없으면 라우트 이름 "(tabs)"가 그대로 보였다. 지금 선택된 탭의 라벨(홈, 전체메뉴 …)을 준다. Android는 뒤로 버튼에 제목이 없다.
        */}
        <Stack.Screen name="(tabs)" options={({ route }) => ({ title: t(tabLabelKey(getFocusedRouteNameFromRoute(route))) })} />
        {/*
          설정은 언어를 바꾸는 화면이다. iOS 뒤로 버튼은 기본적으로 이전 화면(헤더를 숨긴 `(tabs)`)의 제목을 쓰는데, 숨긴 헤더의 제목 변경은
          네이티브에 다시 반영되지 않아 언어를 바꿔도 이전 언어로 남았다. 보이는 화면의 `headerBackTitle`로 같은 값을 직접 넘긴다.
        */}
        <Stack.Screen name="settings/index" options={{ ...canvasPage, headerBackTitle: tabsTitle }} />
        {/* 설정 > 생체 인증 로그인. 뒤로 버튼 제목은 보이는 설정 화면의 제목이라 언어 변경도 따라간다. */}
        <Stack.Screen name="settings/biometric" options={canvasPage} />
        <Stack.Screen name="settings-password" />
        <Stack.Screen name="feature/[id]" options={canvasPage} />
        <Stack.Screen name="notice-popup" options={noticeSheetOptions(sheet, floatingSheet)} />
        <Stack.Screen name="notice-required" options={REQUIRED_NOTICE} />
        <Stack.Screen name="biometric-offer" options={noticeSheetOptions(sheet, floatingSheet)} />
        {/* 설정에서 생체 인증을 켤 때의 본인 확인(인증번호) 시트. 로그인 인증 시트와 같은 모양·높이(단계별 detent는 `StepUpFlow`가 정한다). */}
        <Stack.Screen name="biometric-step-up" options={verifySheetOptions(sheet, prefersFullSheet, fullSheetDetent, floatingSheet)} />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="verify" options={verifySheetOptions(sheet, prefersFullSheet, fullSheetDetent, floatingSheet)} />
        <Stack.Screen name="login-help" options={helpSheetOptions(sheet, prefersFullSheet, fullSheetDetent, floatingSheet)} />
        <Stack.Screen name="temp-password" options={NO_GESTURE} />
      </Stack.Protected>
      <Stack.Screen name="maintenance" options={BLOCKING_SCREEN} />
      <Stack.Screen name="account-locked" options={ACCOUNT_NOTICE} />
      <Stack.Screen name="account-suspended" options={ACCOUNT_NOTICE} />
      <Stack.Screen name="update-required" options={BLOCKING_SCREEN} />
      <Stack.Screen name="insecure-device" options={BLOCKING_SCREEN} />
      <Stack.Screen name="usb-debugging" options={BLOCKING_SCREEN} />
    </Stack>
  );
}
