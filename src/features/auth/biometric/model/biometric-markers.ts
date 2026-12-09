import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { BIOMETRIC_SECURE_KEYS } from '../../session/model/fresh-install';

/**
 * 생체 로그인 SecureStore 표식(비밀 아님, `BIOMETRIC_SECURE_KEYS`): "등록됨", "재등록 대기", 그리고 둘과 로컬 키의 주인 계정(`owner`).
 * 흐름(`biometric-login.ts`)과 상태 계산(`biometric-status.ts`)이 같이 읽는다.
 */
export type BiometricFlag = 'enrolled' | 'reenrollPending' | 'foreignKeyPending';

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

/**
 * 로컬 키의 키 ID(공개 값, 비밀 아님, 앱이 공개키에서 계산). 서버의 앞 8글자와 비교한다(`biometric-login.ts`).
 * `absent`(값 없음: 키 ID를 저장하기 전에 등록한 키)와 `unreadable`(SecureStore 읽기 실패)을 구분한다.
 */
export type StoredKeyId = { status: 'present'; keyId: string } | { status: 'absent' } | { status: 'unreadable' };

export async function readKeyId(): Promise<StoredKeyId> {
  try {
    const keyId = await SecureStore.getItemAsync(BIOMETRIC_SECURE_KEYS.keyId);
    return keyId === null ? { status: 'absent' } : { status: 'present', keyId };
  } catch {
    return { status: 'unreadable' };
  }
}

/** 저장(또는 `null`이면 삭제)에 성공했는가. 등록은 실패하면 "등록됨"을 남기지 않는다. */
export async function writeKeyId(keyId: string | null): Promise<boolean> {
  try {
    if (keyId) await SecureStore.setItemAsync(BIOMETRIC_SECURE_KEYS.keyId, keyId, OPTIONS);
    else await SecureStore.deleteItemAsync(BIOMETRIC_SECURE_KEYS.keyId);
    return true;
  } catch {
    return false;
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
