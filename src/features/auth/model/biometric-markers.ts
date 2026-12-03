import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { BIOMETRIC_SECURE_KEYS } from './fresh-install';

/**
 * 생체 로그인 SecureStore 표식(비밀 아님, `BIOMETRIC_SECURE_KEYS`): "등록됨", "재등록 대기", 그리고 둘과 로컬 키의 주인 계정(`owner`).
 * 흐름(`biometric-login.ts`)과 상태 계산(`biometric-status.ts`)이 같이 읽는다.
 */
export type BiometricFlag = 'enrolled' | 'reenrollPending';

const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export async function hasMarker(flag: BiometricFlag): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(BIOMETRIC_SECURE_KEYS[flag])) !== null;
  } catch {
    return false;
  }
}

export async function setMarker(flag: BiometricFlag, on: boolean): Promise<void> {
  const key = BIOMETRIC_SECURE_KEYS[flag];
  try {
    if (on) await SecureStore.setItemAsync(key, '1', OPTIONS);
    else await SecureStore.deleteItemAsync(key);
  } catch {
    // 표식 실패의 최악은 설정 표시가 한 번 어긋나거나 재등록 안내를 한 번 놓치는 것이다(서버 상태가 최종).
  }
}

/** 로컬 키·표식의 주인 계정 해시. 없거나 읽지 못하면 `null`. */
export async function readOwner(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(BIOMETRIC_SECURE_KEYS.owner);
  } catch {
    return null;
  }
}

export async function writeOwner(account: string | null): Promise<void> {
  try {
    if (account) await SecureStore.setItemAsync(BIOMETRIC_SECURE_KEYS.owner, account, OPTIONS);
    else await SecureStore.deleteItemAsync(BIOMETRIC_SECURE_KEYS.owner);
  } catch {
    // 주인을 적지 못하면 다음 로그인 상태 맞추기가 서버 값으로 다시 정한다(`reconcileBiometric`).
  }
}

/** 등록된 키의 서버 keyId(공개 값, 비밀 아님). 없거나 읽지 못하면 `null`. 아직 비교할 서버 값이 없어 저장만 한다. */
export async function readKeyId(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(BIOMETRIC_SECURE_KEYS.keyId);
  } catch {
    return null;
  }
}

export async function writeKeyId(keyId: string | null): Promise<void> {
  try {
    if (keyId) await SecureStore.setItemAsync(BIOMETRIC_SECURE_KEYS.keyId, keyId, OPTIONS);
    else await SecureStore.deleteItemAsync(BIOMETRIC_SECURE_KEYS.keyId);
  } catch {
    // 일치 확인용 보조 값이라 실패해도 등록 상태는 표식이 정한다.
  }
}

/** 도메인 구분 접두사: 다른 용도의 같은 아이디 해시와 섞이지 않게. */
const ACCOUNT_HASH_PREFIX = 'korpay-biometric-owner-v1|';

/**
 * 계정 구분값: 로그인 아이디(서버 응답 `userId` 우선, 없으면 입력값)의 SHA-256(hex). 아이디 원문을 기기에 남기지 않기 위한 것이며
 * 비밀은 아니다(아이디는 추측 가능한 값이라 해시로 숨길 수 있는 정도는 제한적이다). 아이디를 모르면 `null`.
 */
export async function accountHashOf(userId: string | null): Promise<string | null> {
  const id = userId?.trim();
  if (!id) return null;
  try {
    return await digestStringAsync(CryptoDigestAlgorithm.SHA256, `${ACCOUNT_HASH_PREFIX}${id}`);
  } catch {
    return null;
  }
}
