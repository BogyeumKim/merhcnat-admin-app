import * as SecureStore from 'expo-secure-store';

import { BIOMETRIC_SECURE_KEYS } from './fresh-install';

/**
 * 생체 로그인 SecureStore 표식(비밀 아님, `BIOMETRIC_SECURE_KEYS`): "등록됨"과 "재등록 대기".
 * 흐름(`biometric-login.ts`)과 상태 계산(`biometric-status.ts`)이 같이 읽는다.
 */
export type BiometricMarker = keyof typeof BIOMETRIC_SECURE_KEYS;

export async function hasMarker(marker: BiometricMarker): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(BIOMETRIC_SECURE_KEYS[marker])) !== null;
  } catch {
    return false;
  }
}

export async function setMarker(marker: BiometricMarker, on: boolean): Promise<void> {
  const key = BIOMETRIC_SECURE_KEYS[marker];
  try {
    if (on) await SecureStore.setItemAsync(key, '1', { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    else await SecureStore.deleteItemAsync(key);
  } catch {
    // 표식 실패의 최악은 설정 표시가 한 번 어긋나거나 재등록 안내를 한 번 놓치는 것이다(서버 상태가 최종).
  }
}
