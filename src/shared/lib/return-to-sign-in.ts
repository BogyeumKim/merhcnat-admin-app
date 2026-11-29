import { router } from 'expo-router';

/**
 * 차단·안내 화면(점검, 계정 잠김, 정지)에서 로그인 화면으로 돌아간다. 아래에 화면이 있으면 로그인 화면까지 닫고(`dismissTo`,
 * 로그인 전에 띄운 경우: 스택 [로그인, …, 이 화면] → 마운트된 로그인 폼 값 유지), 이 화면 하나뿐이면 로그인으로 교체한다
 * (로그인 중에 받아 스택을 이 화면 하나로 바꾸고 로그아웃한 경우: 새 로그인 화면, 빈 폼. `core/navigation/route-blocking-error.ts`).
 * 연타 잠금은 호출하는 쪽이 `navigateOnce`로 감싼다.
 */
export function returnToSignIn() {
  if (router.canDismiss()) router.dismissTo('/sign-in');
  else router.replace('/sign-in');
}
