import {
  getAnalytics,
  logLogin,
  logScreenView,
  setAnalyticsCollectionEnabled,
  setUserId,
} from '@react-native-firebase/analytics';
import { useSegments } from 'expo-router';
import { useEffect } from 'react';

import { toScreenName } from './screen-name';
import { setSentryUser } from './sentry';

/**
 * Firebase Analytics 래퍼(모듈 API). 수집은 `firebase.json`에서 기본 꺼짐이고 릴리스 빌드만 켠다(개발 빌드 데이터가 섞이지 않게).
 * 광고 ID·SSAID·IDFV·광고 네트워크 등록·광고 동의 기본값은 `firebase.json`에서 끈다. IDFA는 플러그인 `withoutAdIdSupport`로 빼고 링크한다.
 * 이벤트 파라미터에 로그인 아이디·가맹점·사업자 번호·전화번호·카드·금액을 넣지 않는다.
 */
export function initAnalytics(): void {
  void setAnalyticsCollectionEnabled(getAnalytics(), !__DEV__);
}

/** Firebase 권장 `login` 이벤트의 `method`. 로그인을 끝낸 단계로 정한다. */
export type LoginMethod = 'password' | 'otp' | 'biometric' | 'temp_password';

export function logLoginEvent(method: LoginMethod): void {
  void logLogin(getAnalytics(), { method });
}

/** 서버가 준 사용자별 무작위 `analyticsId`(UUID)만 사용자 ID로 쓴다. 로그인 아이디는 넘기지 않는다. 없으면(이전 서버) 설정하지 않는다. */
export function identifyAnalyticsUser(analyticsId: string | undefined): void {
  if (analyticsId) void setUserId(getAnalytics(), analyticsId);
  // Sentry도 같은 값만 사용자 ID로 쓴다(오류를 Analytics 사용자와 잇는다).
  setSentryUser(analyticsId);
}

/** 로그아웃·세션 종료. */
export function clearAnalyticsUser(): void {
  void setUserId(getAnalytics(), null);
  setSentryUser(undefined);
}

/** 화면 조회는 여기 한 곳에서만 보낸다(자동 화면 보고는 `firebase.json`에서 끔). WebView 탭은 그 탭 화면 하나로 센다. */
export function useScreenTracking(): void {
  const screenName = toScreenName(useSegments());
  useEffect(() => {
    void logScreenView(getAnalytics(), { screen_name: screenName, screen_class: screenName });
  }, [screenName]);
}
