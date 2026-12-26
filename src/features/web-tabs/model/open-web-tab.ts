import { router } from 'expo-router';

import { registerSignOutHandler } from '@/features/auth';
import { navigateOnce } from '@/shared/lib/navigation-lock';

import { resetScope } from './scope-store';
import { webTabOf, type WebPath, type WebTab } from './web-paths';

/** 탭마다 아직 웹에 전하지 못한 마지막 경로(웹도 준비 전에는 마지막 하나만 기억한다). 탭 WebView 훅(`useWebTab`)이 꺼내 간다. */
const pending = new Map<WebTab, WebPath>();
const listeners = new Set<(tab: WebTab) => void>();

/**
 * 웹 탭으로 바꾸고 그 탭 WebView에 웹 경로를 연다(홈 카드 등 사용자 탭, 연타 잠금). 경로가 속한 탭을 경로에서 정한다.
 * 전달은 탭 훅이 상태에 따라 한다: WebView가 아직 없으면 첫 주소로, 있는데 웹이 준비 전이면 `bridge.ready` 뒤에, 준비됐으면 바로 `nav.open`.
 * 웹이 경로를 거부하면 탭 루트에 머문다(앱은 답을 기다리지 않는다). 경로는 로그에 남기지 않는다(MID 등이 들어갈 수 있다).
 */
export function openWebTab(path: WebPath) {
  const tab = webTabOf(path);
  if (tab === null) {
    if (__DEV__) console.warn('[web-tabs] 웹 탭 밖이거나 허용되지 않는 경로라 열지 않았다');
    return;
  }
  navigateOnce(() => {
    pending.set(tab, path);
    listeners.forEach((listener) => listener(tab));
    // 설정 등이 탭 위에 열려 있으면 먼저 닫는다. 그대로 `navigate`하면 그 위에 `(tabs)`가 하나 더 쌓여, 숨은 첫 탭이 경로를 가져간다.
    if (router.canDismiss()) router.dismissAll();
    router.navigate(`/${tab}`);
  });
}

/**
 * 홈에서 연다. 홈의 숫자는 늘 계정 전체라, 웹 탭에서 고른 가맹점이 남아 있으면 누른 카드와 다른 금액이 열린다: 범위를 전체로 되돌리고 연다.
 * 알림과 웹 탭 사이 이동은 `openWebTab`을 써서 고른 범위를 지킨다.
 */
export function openWebTabFromHome(path: WebPath) {
  resetScope();
  openWebTab(path);
}

/** 탭에 걸린 경로를 꺼낸다(꺼내면 지운다). 없으면 `null`. */
export function takePendingPath(tab: WebTab): WebPath | null {
  const path = pending.get(tab) ?? null;
  pending.delete(tab);
  return path;
}

/** 새 경로가 걸릴 때마다 탭 이름으로 알린다. */
export function subscribePendingPath(listener: (tab: WebTab) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// 로그아웃하면 걸린 경로를 버린다. 다음 로그인(다른 계정일 수 있다)의 탭이 이전 사용자의 경로를 열지 않게 한다.
registerSignOutHandler(() => pending.clear());
