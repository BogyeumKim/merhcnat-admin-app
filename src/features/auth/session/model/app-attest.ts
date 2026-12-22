import * as AppIntegrity from '@expo/app-integrity';
import { CodedError } from 'expo';

import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

import { attestAppKey, requestIntegrityNonce } from '../api/integrity-api';

/**
 * iOS App Attest(`@expo/app-integrity`). 키는 설치마다 하나: 만들고(`generateKey`) Apple 증명(`attestKey`)을 서버에 등록한 뒤
 * 로그인마다 assertion을 보낸다. `clientDataHash` = SHA-256(nonce UTF-8 바이트)은 모듈이 계산한다(`attestKeyAsync`·`generateAssertionAsync`).
 * 시뮬레이터·구형 기기는 `isSupported === false`라 증명을 보내지 않는다(서버 AUDIT은 허용).
 */
export const appAttestSupported = process.env.EXPO_OS === 'ios' && AppIntegrity.isSupported;

/** 이 기기에 없는 키(`DCError.invalidKey`). 백업으로 새 iPhone에 옮기면 저장한 키 ID는 복원되지만 Secure Enclave의 키는 따라오지 않는다. */
const INVALID_KEY = 'ERR_APP_INTEGRITY_INVALID_KEY';

let registering: Promise<string | null> | null = null;

/**
 * 새 키를 만들어 서버에 등록한다. 서버가 받아들였을 때(`attested: true`)만 키 ID를 저장한다: `false`(서버 검증 꺼짐·설정 없음)인 키로
 * assertion을 보내면 서버가 모르는 키(`DEVICE_ATTESTATION_REQUIRED`)라 로그인이 재시도에 걸린다.
 * shortcut: 서버가 `false`를 주는 동안은 로그인마다 새 키를 만든다(Apple 왕복 한 번). 서버 검증을 켜면 한 번으로 끝난다.
 * 진행 중인 등록은 공유하고, 로그인 예산(5초)이 지나도 끊지 않아 다음 로그인이 저장된 키를 쓴다.
 */
async function registerKey(deviceId: string): Promise<string | null> {
  const keyId = await AppIntegrity.generateKeyAsync();
  const { nonce } = await requestIntegrityNonce(deviceId);
  const attestation = await AppIntegrity.attestKeyAsync(keyId, nonce);
  const { attested } = await attestAppKey({ deviceId, keyId, nonce, attestation });
  if (!attested) return null;
  storage.setString(STORAGE_KEYS.appAttestKeyId, keyId);
  return keyId;
}

function ensureKey(deviceId: string): Promise<string | null> {
  const stored = storage.getString(STORAGE_KEYS.appAttestKeyId);
  if (stored) return Promise.resolve(stored);
  registering ??= registerKey(deviceId).finally(() => {
    registering = null;
  });
  return registering;
}

/**
 * 로그인 nonce에 대한 assertion. 등록된 키가 없으면(서버 검증 꺼짐) `null`(필드 생략).
 * 키가 이 기기에 없으면 저장한 키 ID를 버리고 한 번만 새로 등록해 다시 만든다. 두 번째 실패와 그 밖의 오류는 그대로 던진다.
 */
export async function appAttestAssertion(deviceId: string, nonce: string): Promise<{ token: string; keyId: string } | null> {
  const sign = async () => {
    const keyId = await ensureKey(deviceId);
    return keyId ? { token: await AppIntegrity.generateAssertionAsync(keyId, nonce), keyId } : null;
  };
  try {
    return await sign();
  } catch (error) {
    if (!(error instanceof CodedError) || error.code !== INVALID_KEY) throw error;
    forgetAppAttestKey();
    return sign();
  }
}

/** 서버가 키를 모름(`DEVICE_ATTESTATION_REQUIRED`): 저장한 키를 버려 다음 수집이 새 키를 증명하게 한다. */
export function forgetAppAttestKey() {
  storage.remove(STORAGE_KEYS.appAttestKeyId);
}
