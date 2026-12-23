import { router } from 'expo-router';

import { navigateOnce } from './navigation-lock';

/**
 * 지금 화면(시트, 모달, 설정)을 닫는다. 뒤로 갈 화면이 없으면 아무것도 하지 않는다: 닫기 직전에 세션이 끝나거나 시트가 먼저 닫히면
 * `router.back()`이 "GO_BACK was not handled" 오류를 낸다. 연타로 아래 화면까지 닫히지 않게 이동 잠금을 거친다.
 */
export function closeScreen() {
  navigateOnce(() => {
    if (router.canGoBack()) router.back();
  });
}
