/**
 * iOS: `expo-local-authentication`이 프롬프트 취소 API를 제공하지 않는다(`cancelAuthenticate`는 Android 전용).
 * 프롬프트는 사용자가 닫거나 시스템이 끊을 때까지 남고, 그 결과는 게이트가 세션 세대 비교로 버린다.
 */
export function cancelBiometricPrompt() {}
