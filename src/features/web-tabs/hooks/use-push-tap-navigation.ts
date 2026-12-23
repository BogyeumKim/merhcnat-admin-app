import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';
import { useEffect } from 'react';

import { isUsbDebuggingBlocked } from '@/features/app-status';
import { isSignedInNow, registerSignOutHandler, useIsSignedIn } from '@/features/auth';

import { openWebTab } from '../model/open-web-tab';
import { pushPathOf, type WebPath } from '../model/web-paths';

/** 로그인 전에 누른 푸시가 열 경로(메모리만, 마지막 탭이 이긴다). 로그인이 끝나면 연다. */
let afterSignIn: WebPath | null = null;

// 로그아웃하면 버린다: 다음 로그인(다른 계정일 수 있다)이 이전 탭의 경로를 열지 않게 한다.
registerSignOutHandler(() => {
  afterSignIn = null;
});

function handleResponse(response: NotificationResponse) {
  // 처리한 응답은 지운다(expo-notifications 문서): 다음 실행·재마운트의 `getLastNotificationResponse`가 같은 탭을 다시 주지 않는다.
  clearLastNotificationResponse();
  const path = pushPathOf(response.notification.request.content.data);
  // 앱 실행마다 로그인하므로(토큰은 메모리 전용) 콜드 스타트 탭은 항상 로그인 뒤로 미룬다. 잘못된 경로는 평소 시작(로그인 뒤 홈)이다.
  if (!isSignedInNow()) afterSignIn = path;
  // `openWebTab`은 위에 열린 화면을 닫으므로, USB 디버깅 차단 화면을 알림으로 지나치지 못하게 한다.
  else if (path && !isUsbDebuggingBlocked()) openWebTab(path);
}

/**
 * 푸시 탭 → 관련 화면(Expo Router 문서의 방식): 콜드 스타트는 `getLastNotificationResponse`, 실행 중에는 응답 리스너.
 * 경로 검사는 `pushPathOf`(웹 탭 `nav.open`과 같은 검사 + 푸시 허용 목록). 루트 내비게이터에서 한 번 마운트한다.
 */
export function usePushTapNavigation(): void {
  const signedIn = useIsSignedIn();

  useEffect(() => {
    const last = getLastNotificationResponse();
    if (last) handleResponse(last);
    const subscription = addNotificationResponseReceivedListener(handleResponse);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!signedIn || afterSignIn === null) return;
    openWebTab(afterSignIn);
    afterSignIn = null;
  }, [signedIn]);
}
