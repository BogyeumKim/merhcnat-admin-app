import * as SecureStore from 'expo-secure-store';

import { isApiError } from '@/shared/api/errors';
import { translate } from '@/shared/i18n';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

import { biometricKey, type SignResult } from './biometric-key';
import { loadDeviceSecret } from './device-secret';
import { BIOMETRIC_SECURE_KEYS } from './fresh-install';
import { assembleJws, jwsSigningInput } from './jws';
import type { Authenticated, BiometricChallenge, VerifyApiResult } from './schemas';
import { biometricApi } from '../api/biometric-api';

/**
 * crypto-bound 생체 인증(설계 `docs/architecture/biometric-login.md`). 로그인은 항상 아이디·비밀번호이고, 이 기기에 생체 키가 등록된
 * 메시지 코드 계정은 비밀번호 다음 단계(`MFA_REQUIRED`의 `biometric`)에서 **인증번호 대신** 생체 서명으로 확인한다(2026-12-02 사용자 결정).
 * 서버가 준 일회용 challenge 값으로 JWS(ES256 compact)를 만들어 생체로만 풀리는 하드웨어 키로 서명하고 서버가 공개키로 검증한다.
 * 생체가 실패·취소·잠기면 같은 흐름에서 인증번호로 확인한다. 토큰 정책은 그대로다(매번 서버가 새 토큰, 메모리 전용).
 *
 * 기기에 남는 것: 하드웨어 개인키(밖으로 나오지 않음), SecureStore 표식 둘(비밀 아님, `BIOMETRIC_SECURE_KEYS`),
 * kv-store "다시 보지 않기". JWS·challenge·deviceSecret은 로그로 남기지 않는다.
 *
 * 실패 처리. 서버는 기기 비밀키가 맞은 뒤의 서명 실패를 비밀번호 실패 횟수에 합산한다(5번째는 400 `ACCOUNT_LOCKED` → 기존 잠김 화면).
 * 앱은 실패한 challenge를 재시도하지 않는다:
 * - 취소·OS 생체 잠금·일시적 실패·서버 `BIOMETRIC_INVALID`: 키는 그대로 두고 인증번호로 확인한다(서버도 등록을 유지, 다음 로그인에 다시 생체).
 * - 키 무효(생체 정보 변경, 프롬프트 단계에서 감지): 키와 "등록됨" 표식을 지우고 "재등록 대기"를 남긴 뒤 인증번호로 확인한다
 *   → 로그인 뒤 대화상자 없이 프롬프트 한 번으로 다시 등록(`biometric-follow-up.ts`).
 * 기기 비밀키: 생체 확인 성공은 새 비밀키를 주지 않는다(기존 값 유지). 인증번호 로그인은 성공마다 새 비밀키를 주고 `completeLogin`이 저장한다.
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
    // 표식 실패의 최악은 설정 토글 표시가 한 번 어긋나거나 재등록을 한 번 놓치는 것이다(서버 상태가 최종).
  }
}

/** 로컬 키와 "등록됨" 표식을 지운다. "재등록 대기"는 호출자가 정한다. */
async function clearLocalKey(): Promise<void> {
  await biometricKey.deleteKey().catch(() => undefined);
  await setMarker(BIOMETRIC_SECURE_KEYS.enrolled, false);
}

/** 키가 무효가 됨(생체 정보 변경): 이전에 등록한 사용자이므로 다음 로그인 뒤 조용히 다시 등록한다. */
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

/** 이 기기에 생체 로그인이 켜져 있는가(설정 토글 표시용). */
export const isBiometricLoginEnrolled = () => hasMarker(BIOMETRIC_SECURE_KEYS.enrolled);

/** 인증번호로 확인해야 하는 이유. `cancelled`는 사용자가 [인증번호로 받기]를 고른 것이라 따로 안내하지 않는다(`auth.biometricLogin.fallback.<reason>`). */
export type BiometricFallbackReason = 'cancelled' | 'lockedOut' | 'changed' | 'invalid' | 'unavailable' | 'failed';

export type BiometricVerifyOutcome = { kind: 'verified'; result: VerifyApiResult } | { kind: 'useCode'; reason: BiometricFallbackReason };

/**
 * 로그인 생체 단계(`MFA_REQUIRED`의 `biometric`): 생체 프롬프트 안에서 challenge를 서명해 서버에 보낸다. 프롬프트의 취소 버튼이 [인증번호로 받기]다.
 * 서버 차단 오류(점검·잠김·정지 등)는 그대로 던진다. `challengeToken`과 `signal`은 인증번호 단계와 같은 challenge(`challenge-vault`)의 것이다.
 */
export async function verifyWithBiometric(
  challenge: BiometricChallenge,
  challengeToken: string,
  signal: AbortSignal,
): Promise<BiometricVerifyOutcome> {
  // 서버는 등록됐다고 보지만 이 기기에 키나 기기 비밀키가 없다(앱 데이터 삭제 등): 프롬프트 없이 인증번호로 간다. 로그인 뒤 상태 맞추기가 정리한다.
  const deviceSecret = await loadDeviceSecret();
  if (!deviceSecret || !(await biometricKey.hasKey())) return { kind: 'useCode', reason: 'unavailable' };

  const signed = await signChallenge(challenge, translate('auth.biometricLogin.prompt'), translate('auth.biometricLogin.useCode'));
  switch (signed.status) {
    case 'signed':
      break;
    case 'invalidated':
      await invalidateLocalKey();
      return { kind: 'useCode', reason: 'changed' };
    case 'cancelled':
    case 'lockedOut':
    case 'unavailable':
    case 'failed':
      return { kind: 'useCode', reason: signed.status };
  }

  try {
    const result = await biometricApi.verify({ challengeToken, challengeId: challenge.challengeId, jws: signed.jws, deviceSecret, signal });
    return { kind: 'verified', result };
  } catch (error) {
    // 서버 거부는 등록을 유지한다(서버 계약): 키는 지우지 않고 인증번호로 확인한다. 키가 실제로 무효면 프롬프트 단계에서 `invalidated`로 잡힌다.
    if (isApiError(error) && error.code === 'BIOMETRIC_INVALID') return { kind: 'useCode', reason: 'invalid' };
    throw error;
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
