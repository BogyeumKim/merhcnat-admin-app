import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

import { biometricKey } from '../../biometric/model/biometric-key';

/** SecureStore 키. 설치 확인 전에 다른 모듈이 직접 읽지 않도록 이 파일에서만 정의한다. */
export const DEVICE_SECURE_KEYS = {
  id: 'device.id',
  secret: 'device.secret',
} as const;

/**
 * 생체 로그인 표식(비밀 아님, `biometric-markers.ts`). `enrolled`: 이 기기의 키가 서버에 등록됨,
 * `reenrollPending`: 키가 무효가 돼(생체 정보 변경) 다음 인증번호 로그인 뒤 재등록 안내 시트를 띄운다,
 * `owner`: 키와 표식이 어느 계정 것인지(아이디 SHA-256, 다른 계정이 로그인하면 정리),
 * `keyId`: 로컬 키의 키 ID(SHA-256(SPKI DER) hex 64자, 앱이 계산). 서버 `biometric.keyId`·`biometricKeyId`(앞 8글자)와 비교한다,
 * `foreignKeyPending`: 서버에 이 기기 키가 아닌 키가 등록돼 있어 다른 키 안내가 끝나지 않음(해제·재등록 때까지 로그인마다 다시 안내).
 */
export const BIOMETRIC_SECURE_KEYS = {
  enrolled: 'biometric.enrolled',
  reenrollPending: 'biometric.reenrollPending',
  owner: 'biometric.owner',
  keyId: 'biometric.keyId',
  foreignKeyPending: 'biometric.foreignKeyPending',
} as const;

/** 삭제된 "아이디 저장" 기능이 남겼을 수 있는 값. 재설치 때 함께 지운다. */
const LEGACY_SECURE_KEYS = ['login.savedUserId'] as const;

let freshInstallPromise: Promise<void> | null = null;

async function wipeIfFreshInstall(): Promise<void> {
  if (storage.getString(STORAGE_KEYS.installMarker)) return;

  const keys = [
    DEVICE_SECURE_KEYS.id,
    DEVICE_SECURE_KEYS.secret,
    BIOMETRIC_SECURE_KEYS.enrolled,
    BIOMETRIC_SECURE_KEYS.reenrollPending,
    BIOMETRIC_SECURE_KEYS.owner,
    BIOMETRIC_SECURE_KEYS.keyId,
    BIOMETRIC_SECURE_KEYS.foreignKeyPending,
    ...LEGACY_SECURE_KEYS,
  ];
  // 생체 로그인 키(Secure Enclave)도 Keychain 항목이라 앱 삭제 뒤에 남는다: 새 기기로 보고 함께 지운다.
  // 키 삭제 실패는 정리 완료를 막지 않는다(막으면 기기 ID를 매번 다시 지운다). 표식이 없어 쓰이지 않고 다음 등록이 같은 별칭을 교체한다.
  await biometricKey.deleteKey().catch(() => undefined);
  const results = await Promise.allSettled(keys.map((key) => SecureStore.deleteItemAsync(key)));
  // 하나라도 지우지 못했으면 표식을 남기지 않아 다음 접근에서 다시 지운다.
  if (results.some((result) => result.status === 'rejected')) throw new Error('fresh install wipe failed');

  storage.setString(STORAGE_KEYS.installMarker, '1');
}

/**
 * 설치 후 첫 실행이면 이전 설치의 기기 값(기기 ID·비밀키·생체 키와 표식)을 지운다.
 * iOS Keychain 항목은 앱을 삭제해도 남아, 재설치한 앱이 등록 기기로 인정돼 OTP를 건너뛴다.
 * 결제 앱이므로 재설치는 새 기기로 본다(Android는 삭제 때 이미 지워지므로 무해하다).
 * 표식은 앱 삭제 때 함께 지워지는 kv-store에 둔다. 동시 호출자는 하나의 promise를 공유하고,
 * 실패는 캐시하지 않으며 로그인을 막지 않는다: 남은 값이 쓰여도 최악은 서버가 OTP를 묻는 것이다.
 */
export function ensureFreshInstallHandled(): Promise<void> {
  freshInstallPromise ??= wipeIfFreshInstall().catch(() => {
    freshInstallPromise = null;
  });
  return freshInstallPromise;
}
