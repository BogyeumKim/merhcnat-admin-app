import * as SecureStore from 'expo-secure-store';

import { isApiError } from '@/shared/api/errors';
import { translate } from '@/shared/i18n';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

import { biometricKey, type SignResult } from './biometric-key';
import { getDeviceInfo } from './device-info';
import { clearDeviceSecret, loadDeviceSecret } from './device-secret';
import { BIOMETRIC_SECURE_KEYS, ensureFreshInstallHandled } from './fresh-install';
import { assembleJws, jwsSigningInput } from './jws';
import type { Authenticated, VerifyApiResult } from './schemas';
import { biometricApi, type BiometricChallenge } from '../api/biometric-api';

/**
 * crypto-bound 생체 로그인(설계 `docs/architecture/biometric-login.md`). 서버가 준 일회용 챌린지 값으로 JWS(ES256 compact)를 만들어
 * 생체로만 풀리는 하드웨어 키로 서명하고 서버가 공개키로 검증한다. 토큰 정책은 그대로다: 생체 로그인도 매번 서버가 새 토큰을 주고 토큰은 메모리에만 둔다.
 *
 * 기기에 남는 것: 하드웨어 개인키(밖으로 나오지 않음), SecureStore 표식 둘(비밀 아님, `BIOMETRIC_SECURE_KEYS`),
 * kv-store "다시 보지 않기". JWS·챌린지·deviceSecret은 로그로 남기지 않는다.
 *
 * 실패 처리(2026-12-02 사용자 결정). 서버는 기기 비밀키가 맞은 뒤의 서명 실패를 비밀번호 실패 횟수에 합산한다(서버 1단계 계약,
 * 5번째는 400 `ACCOUNT_LOCKED` → 기존 잠김 화면). 앱은 실패한 챌린지를 재시도하지 않는다:
 * - OS 생체 잠금: 키는 두고 저장된 deviceSecret만 지운다 → 비밀번호 + OTP → 새 deviceSecret, 서버 등록은 유지 → 다음 실행 생체 로그인(재등록 없음).
 * - 키 무효(생체 정보 변경)·서버 `BIOMETRIC_INVALID`: 키와 "등록됨" 표식을 지우고 "재등록 대기"를 남긴다 → 비밀번호 로그인 뒤 대화상자 없이 다시 등록.
 */

async function hasMarker(key: string): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(key)) !== null;
  } catch {
    return false;
  }
}

async function setMarker(key: string, on: boolean): Promise<void> {
  try {
    if (on) await SecureStore.setItemAsync(key, '1', { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    else await SecureStore.deleteItemAsync(key);
  } catch {
    // 표식 실패의 최악은 생체 로그인 버튼이 한 번 더 보이거나 안 보이는 것이다(서버가 최종 판단).
  }
}

/** 로컬 키와 "등록됨" 표식을 지운다. "재등록 대기"는 호출자가 정한다. */
async function clearLocalKey(): Promise<void> {
  await biometricKey.deleteKey().catch(() => undefined);
  await setMarker(BIOMETRIC_SECURE_KEYS.enrolled, false);
}

/** 키가 무효가 됨(생체 정보 변경, 서버 `BIOMETRIC_INVALID`): 이전에 등록한 사용자이므로 다음 로그인 뒤 조용히 다시 등록한다. */
async function invalidateLocalKey(): Promise<void> {
  await clearLocalKey();
  await setMarker(BIOMETRIC_SECURE_KEYS.reenrollPending, true);
}

type SignedChallenge = { status: 'signed'; jws: string } | { status: Exclude<SignResult['status'], 'signed'> };

/** JWS 헤더. `kid`는 선택이고(넣으면 keyId와 같아야 함) 서버는 저장된 공개키로 검증하므로 넣지 않는다. */
const JWS_HEADER = { alg: 'ES256', typ: 'JWT' } as const;

/**
 * 챌린지 → JWS 서명 입력 → 생체 프롬프트 안에서 하드웨어 서명(DER) → JWS compact(ES256 r‖s).
 * 서버 claims는 그대로 복사하고 `iat`(초)만 더한다(서버 허용 ±300초, 실제 만료는 서버의 120초). `exp`는 선택이라 넣지 않는다(기기 시계 오차로 거부될 여지를 없앤다).
 */
async function signChallenge(challenge: BiometricChallenge, title: string, cancelLabel: string): Promise<SignedChallenge> {
  const claims = { ...challenge.claims, iat: Math.floor(Date.now() / 1000) };
  const signingInput = jwsSigningInput(JWS_HEADER, claims);
  const signed = await biometricKey.sign(signingInput, {
    title,
    // Android 기본 부제목(영문)을 쓰지 않도록 항상 넘긴다. iOS는 시스템 문구를 쓴다.
    subtitle: translate('auth.biometricLogin.promptSubtitle'),
    cancelLabel,
  });
  if (signed.status !== 'signed') return signed;
  try {
    return { status: 'signed', jws: assembleJws(signingInput, signed.derSignature) };
  } catch {
    // DER 형식이 아니면(백엔드 이상) 보낼 수 없다.
    return { status: 'failed' };
  }
}

/** 로그인 화면에 생체 로그인을 보일지: 등록 표식 + 하드웨어 키 + 등록 기기 비밀키(잠금 뒤 OTP 전이면 없음)가 모두 있어야 한다. */
export async function isBiometricLoginReady(): Promise<boolean> {
  await ensureFreshInstallHandled();
  const [enrolled, hasKey, deviceSecret] = await Promise.all([
    hasMarker(BIOMETRIC_SECURE_KEYS.enrolled),
    biometricKey.hasKey().catch(() => false),
    loadDeviceSecret(),
  ]);
  return enrolled && hasKey && deviceSecret !== undefined;
}

/** 이 기기에 생체 로그인이 켜져 있는가(설정 토글 표시용). */
export const isBiometricLoginEnrolled = () => hasMarker(BIOMETRIC_SECURE_KEYS.enrolled);

/** 비밀번호로 로그인해야 하는 이유(로그인 화면 안내 문구 `auth.biometricLogin.notice.<reason>`). */
export type BiometricFallbackReason = 'lockedOut' | 'changed' | 'invalid' | 'unavailable' | 'failed';

export type BiometricSignInOutcome =
  | { kind: 'signedIn'; result: VerifyApiResult }
  | { kind: 'cancelled' }
  | { kind: 'usePassword'; reason: BiometricFallbackReason };

/**
 * 생체 로그인: 챌린지 → 생체 프롬프트 안에서 서명 → 로그인. 서버 차단 오류(점검·잠김·정지 등)는 그대로 던진다.
 * 무결성 nonce는 일회용이라 시도마다 기기 정보를 새로 모은다. 챌린지도 일회용(120초)이라 실패하면 다음 시도에서 새로 받는다.
 */
export async function signInWithBiometric(): Promise<BiometricSignInOutcome> {
  const device = await getDeviceInfo();
  const challenge = await biometricApi.requestLoginChallenge(device);
  const signed = await signChallenge(challenge, translate('auth.biometricLogin.prompt'), translate('auth.biometricLogin.usePassword'));

  switch (signed.status) {
    case 'signed':
      break;
    case 'cancelled':
      return { kind: 'cancelled' };
    case 'lockedOut':
      await clearDeviceSecret();
      return { kind: 'usePassword', reason: 'lockedOut' };
    case 'invalidated':
      await invalidateLocalKey();
      return { kind: 'usePassword', reason: 'changed' };
    case 'unavailable':
    case 'failed':
      return { kind: 'usePassword', reason: signed.status };
  }

  try {
    return { kind: 'signedIn', result: await biometricApi.login({ challengeId: challenge.challengeId, jws: signed.jws, device }) };
  } catch (error) {
    if (!isApiError(error) || error.code !== 'BIOMETRIC_INVALID') throw error;
    await invalidateLocalKey();
    return { kind: 'usePassword', reason: 'invalid' };
  }
}

export type BiometricEnrollResult = 'enrolled' | 'cancelled' | 'lockedOut' | 'unavailable' | 'failed';

/**
 * 생체 키 등록(로그인한 세션, 비밀번호 재입력 없음): ENROLL 챌린지 → 새 키 → 생체 프롬프트 안에서 소유 증명 JWS 서명 → 공개키 등록.
 * 서버 오류는 키를 지운 뒤 그대로 던진다. 성공하면 "등록됨"을 남기고 "재등록 대기"를 지운다.
 */
export async function enrollBiometric(): Promise<BiometricEnrollResult> {
  const deviceSecret = await loadDeviceSecret();
  // 등록 기기(OTP로 받은 비밀키)만 등록할 수 있다(서버 조건부 UPDATE).
  if (!deviceSecret) return 'failed';
  const challenge = await biometricApi.requestEnrollChallenge();

  let publicKey: string;
  try {
    publicKey = (await biometricKey.createKey()).publicKeySpki;
  } catch {
    return 'unavailable';
  }

  const signed = await signChallenge(challenge, translate('auth.biometricLogin.enrollPrompt'), translate('common.cancel'));
  if (signed.status !== 'signed') {
    await biometricKey.deleteKey().catch(() => undefined);
    return signed.status === 'invalidated' ? 'failed' : signed.status;
  }

  try {
    await biometricApi.enroll({
      challengeId: challenge.challengeId,
      publicKey,
      jws: signed.jws,
      deviceSecret,
      platform: process.env.EXPO_OS === 'android' ? 'ANDROID' : 'IOS',
    });
  } catch (error) {
    await biometricKey.deleteKey().catch(() => undefined);
    throw error;
  }
  await setMarker(BIOMETRIC_SECURE_KEYS.enrolled, true);
  await setMarker(BIOMETRIC_SECURE_KEYS.reenrollPending, false);
  return 'enrolled';
}

/** 사용자가 끔(설정): 서버 등록을 지운 뒤(실패하면 그대로 던짐) 로컬 키와 표식을 지운다. */
export async function disableBiometric(): Promise<void> {
  await biometricApi.remove();
  await clearLocalKey();
  await setMarker(BIOMETRIC_SECURE_KEYS.reenrollPending, false);
}

/** 로그인 직후 할 일: 없음, 등록 제안 대화상자, 대화상자 없는 재등록(이전에 등록했던 사용자). */
export type BiometricFollowUp = 'none' | 'offer' | 'reenroll';

/**
 * 로그인 완료 응답의 서버 상태(`biometricEnrolled`, 로그인 유형)에 로컬 키를 맞추고 다음 할 일을 고른다.
 * - TOTP 계정: 생체 로그인 대상이 아니다. 로컬 흔적을 모두 지운다.
 * - 서버·로컬 모두 등록: 그대로(OS 잠금 뒤 OTP 재로그인도 여기: 키를 유지했으므로 재등록 없음).
 * - 어긋남(서버가 지움: 기기 교체·관리자 초기화, 또는 로컬 키 유실): 로컬 키를 지우고 재등록 대기면 조용히 재등록, 아니면 제안.
 * 생체를 지금 쓸 수 없으면(미등록·OS 잠금) 아무것도 하지 않는다. 재등록 대기 표식은 남아 다음 로그인에서 다시 시도한다.
 */
export async function reconcileBiometric({ eligible, enrolled }: Authenticated['biometric']): Promise<BiometricFollowUp> {
  const [hasEnrolledMarker, hasKey, reenrollPending] = await Promise.all([
    hasMarker(BIOMETRIC_SECURE_KEYS.enrolled),
    biometricKey.hasKey().catch(() => false),
    hasMarker(BIOMETRIC_SECURE_KEYS.reenrollPending),
  ]);
  if (!eligible) {
    await clearLocalKey();
    await setMarker(BIOMETRIC_SECURE_KEYS.reenrollPending, false);
    return 'none';
  }
  if (enrolled && hasEnrolledMarker && hasKey) return 'none';
  if (hasEnrolledMarker || hasKey) await clearLocalKey();

  if (!(await biometricKey.isAvailable())) return 'none';
  if (reenrollPending) return 'reenroll';
  return isBiometricOfferDeclined() ? 'none' : 'offer';
}

/** 등록 제안에서 "다시 보지 않기"를 골랐는가(기기에만 저장, 설정에서 직접 켤 수는 있다). */
export const isBiometricOfferDeclined = () => storage.getString(STORAGE_KEYS.biometricOfferDeclined) === '1';

export const declineBiometricOffer = () => storage.setString(STORAGE_KEYS.biometricOfferDeclined, '1');
