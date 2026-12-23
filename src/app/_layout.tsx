import '@/shared/i18n';

import * as Sentry from '@sentry/react-native';
import { NavigationBar } from 'expo-navigation-bar';
import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { LogBox } from 'react-native';

import { RootNavigator } from '@/core/navigation/root-stack';
import { useStartupGate } from '@/core/navigation/use-startup-gate';
import { AppProviders } from '@/core/providers/app-providers';
import { checkDeviceSecurity } from '@/features/app-status';
import { ensureFreshInstallHandled } from '@/features/auth';
import { useNotificationChannels } from '@/shared/lib/notification-channels';
import { applySavedTheme } from '@/shared/model/theme-preference-store';
import { initAnalytics, useScreenTracking } from '@/shared/observability/analytics';
import { initSentry, reportRenderError, useSentryNavigation } from '@/shared/observability/sentry';
import { ErrorScreen } from '@/shared/ui/error-screen';

/** 오류·성능 보고를 가장 먼저 켠다(DSN이 없으면 꺼진 채 초기화만 한다). 정책: `shared/observability/sentry.ts`. */
initSentry();

/** 사용 분석(Firebase Analytics): 릴리스 빌드만 수집한다. 정책: `shared/observability/analytics.ts`. */
initAnalytics();

/** 저장된 화면 모드를 첫 렌더 전에 적용한다(밝은 화면이 번쩍이지 않게). */
applySavedTheme();

SplashScreen.preventAutoHideAsync();

/** 스플래시가 로그인 화면으로 부드럽게 바뀐다(로고가 이어져 보이게, 시스템 페이드). */
SplashScreen.setOptions({ fade: true, duration: 250 });

/** 재설치 직후 iOS Keychain에 남은 이전 설치의 기기 값을 로그인 전에 지운다(실패해도 로그인을 막지 않는다). */
ensureFreshInstallHandled();

/** 기기 보안 검사를 첫 렌더와 나란히 시작한다(실행마다 한 번). 결과는 `useStartupGate`가 기다려 스플래시를 내린다. */
checkDeviceSecurity();

/**
 * 루트 스택의 기본 화면(anchor): 로그아웃 상태로 시작하면 `(tabs)`가 막혀 Expo Router가 대신 보여줄 화면을 고르는데,
 * anchor가 없으면 파일 순서상 첫 화면(`verify` 시트)을 스택의 첫 화면(카드)으로 잠깐 띄웠다. anchor는 콜드 스타트·딥링크에만 쓰이고
 * 앱 안 이동(시트 열기 등)은 바꾸지 않는다. 로그인 상태에서는 `sign-in`이 막혀 있어 지금처럼 남은 첫 화면(`(tabs)`)으로 간다.
 */
export const unstable_settings = { anchor: 'sign-in' };

/**
 * 차단 화면(점검·업데이트)은 스택을 비우고 단독으로 남기므로(뒤로 돌아갈 화면이 없어야 함) 카드로 그려진다는 경고를 감수한다.
 */
LogBox.ignoreLogs([
  'uses presentation "fullScreenModal" but is the first screen in its native stack',
  'Sending `onAnimatedValueUpdate` with no listeners registered',
]);

/** 어떤 라우트든 렌더링 중 던져진 오류를 받는 최후의 화면 (Expo Router가 레이아웃을 이 화면으로 감싼다). */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  // 경계가 잡은 렌더 오류는 전역 핸들러로 가지 않으므로 직접 보고한다(DSN 없으면 보내지 않고 오류 코드도 없음).
  return <ErrorScreen onRetry={retry} supportCode={reportRenderError(error)} />;
}

/** 라우트 파일은 얇게: 스택·가드·시트 옵션은 `core/navigation/root-stack`, provider는 `core/providers/app-providers`. */
function RootLayout() {
  // hydrate할 것은 없고(세션은 메모리, i18n은 동기 초기화) 기기 보안 검사만 기다린 뒤 스플래시를 내린다.
  useStartupGate();
  useScreenTracking();
  useSentryNavigation();
  // Android 알림 채널(결제·정산·공지·보안)을 만들고 이름을 앱 언어에 맞춘다.
  useNotificationChannels();

  return (
    <AppProviders>
      {/* Android 3버튼 바: 대비 스크림을 끄고(app.config.ts `enforceContrast: false`) 버튼 색만 현재 테마를 따른다(실행 중 라이트·다크 전환 포함). */}
      <NavigationBar style="auto" />
      <RootNavigator />
    </AppProviders>
  );
}

export default Sentry.wrap(RootLayout);
