import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import { navigateOnce } from '@/shared/lib/navigation-lock';
import { returnToSignIn } from '@/shared/lib/return-to-sign-in';

import { authFlowActions } from '../../session/model/auth-flow-store';

/** 진행 중이던 인증 흐름(challenge·토큰)을 지우고 로그인 화면으로 돌아간다. 연타·뒤로가기 중복은 `navigateOnce`가 막는다. */
function leaveToSignIn() {
  navigateOnce(() => {
    authFlowActions().clear();
    returnToSignIn();
  });
}

/**
 * 잠김·정지 안내 화면의 나가기 동작. 점검·업데이트와 달리 계정 단위 안내라 앱을 막지 않고 로그인 화면으로 돌아갈 수 있다.
 * - [로그인 화면으로]와 Android 뒤로가기: 같은 `returnToSignIn`. 로그인 전에 띄운 안내(스택 [로그인, 안내])는 로그인 화면까지 닫아
 *   아이디·비밀번호가 남고, 로그인 중에 받은 안내(스택 [안내] 하나, `route-blocking-error.ts`)는 새 로그인 화면(빈 폼)으로 교체한다.
 *   Android 뒤로가기를 기본 처리(`goBack`)에 맡기지 않는 이유: 안내가 스택의 유일한 화면이면 앱이 종료된다.
 * - iOS 뒤로 스와이프: 아래에 로그인 화면이 있을 때만 네이티브 pop(값 유지). 인증 시트는 안내를 띄울 때 이미 닫혀 정리됐다.
 * 고객센터 연락은 `SupportContactButtons`.
 */
export function useAccountNoticeActions() {
  useEffect(() => {
    // 화면이 나중에 등록한 리스너가 먼저 불리므로 내비게이터의 기본 뒤로가기보다 앞선다(`useBlockBackButton`과 같은 방식).
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leaveToSignIn();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return { back: leaveToSignIn };
}
