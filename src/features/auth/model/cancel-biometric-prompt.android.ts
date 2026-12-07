import * as LocalAuthentication from 'expo-local-authentication';

/**
 * 떠 있는 생체·기기 암호 프롬프트를 닫는다(Android `BiometricPrompt.cancelAuthentication`).
 * 진행 중인 `authenticateAsync`는 `user_cancel`로 끝난다. 프롬프트가 없으면 아무 일도 하지 않는다.
 * 닫기 실패는 무시한다: 결과는 어차피 게이트가 세션 세대 비교로 버린다.
 */
export function cancelBiometricPrompt() {
  LocalAuthentication.cancelAuthenticate().catch(() => undefined);
}
