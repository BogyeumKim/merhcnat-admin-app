import {
  BiometricStrength,
  createKeys,
  deleteKeys,
  getPublicKey,
  isSensorAvailable,
  keyExists,
  signWithOptions,
} from '@sbaiahmed1/react-native-biometrics';
import { CryptoDigestAlgorithm, digest } from 'expo-crypto';

import { base64Decode, toBase64Url } from './jws';

/**
 * 키 ID = 공개키 X.509 SPKI DER의 SHA-256 소문자 hex 64자(서버 f913f0c와 같은 정의). 서버 값만 믿지 않고 앱이 직접 계산한다.
 * `publicKeySpki`는 base64/base64url 모두 받는다.
 */
export async function keyIdOf(publicKeySpki: string): Promise<string> {
  const hash = new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, Uint8Array.from(base64Decode(publicKeySpki))));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * 생체 로그인 키의 앱 쪽 인터페이스. 앱의 다른 코드는 `biometricKey`만 쓴다(백엔드를 바꾸면 이 파일만 고친다).
 * 백엔드: `@sbaiahmed1/react-native-biometrics` 1.0.0(채택 시 0.17.1, 2026-12-02 사용자 결정, 직접 만든 모듈은 `parked/biometric-key-native` 브랜치).
 *
 * 키 보안 속성(라이브러리 0.17.1 소스로 확인):
 * - EC P-256(`ec256`), 서명 SHA256withECDSA(DER). iOS `ecdsaSignatureMessageX962SHA256`.
 * - iOS: Secure Enclave(`kSecAttrTokenIDSecureEnclave`), 접근 제어 `.privateKeyUsage` + `.biometryCurrentSet`(`biometricStrength: 'strong'`일 때),
 *   `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly`. 생체 정보가 바뀌면 키를 쓸 수 없다(라이브러리가 domain state도 비교해
 *   `BIOMETRY_CURRENT_SET_CHANGED`로 알린다). `allowDeviceCredentials: false`라 `.userPresence`(암호 폴백)가 아니다.
 * - Android: Keystore(StrongBox가 있으면 StrongBox, 실패 시 TEE), `setUserAuthenticationRequired(true)` +
 *   `setUserAuthenticationValidityDurationSeconds(-1)`(매 사용 인증, CryptoObject 필요 = Class 3 생체만), 생체 등록 변경 시 무효
 *   (`setInvalidatedByBiometricEnrollment` 기본값 true). 서명 프롬프트의 인증 수단은 `getKeyAuthenticator`가 **키 속성에서** 정하므로
 *   약한 생체·기기 암호로 내려가지 않는다(약한 폴백은 `simplePrompt`·가용성 확인에만 있다). `disableDeviceFallback: true`도 함께 준다.
 * - 개인키는 하드웨어 밖으로 나오지 않고, 서명은 생체 프롬프트 안에서만 만들어진다.
 * - 라이브러리 로그(JS logger, 네이티브 debug mode)는 기본 꺼짐이고 켜지 않는다: 서명·공개키가 로그에 남지 않게.
 */
export type SignResult =
  | { status: 'signed'; /** SHA256withECDSA DER 서명, base64(라이브러리 출력 그대로) */ derSignature: string }
  /** 사용자가 닫음(시스템·다른 앱이 끊은 경우 포함). */
  | { status: 'cancelled' }
  /** 키가 없거나 생체 정보가 바뀌어 영구히 쓸 수 없다. 다시 등록해야 한다. */
  | { status: 'invalidated' }
  /** 불일치가 반복돼 OS가 생체를 잠금. 키는 그대로 쓸 수 있다(잠금이 풀리면). */
  | { status: 'lockedOut' }
  /** 생체가 등록돼 있지 않거나 하드웨어를 쓸 수 없다. */
  | { status: 'unavailable' }
  | { status: 'failed' };

/** 이 기기에 하나뿐인 생체 로그인 키의 별칭(기기는 계정과 1:1). 재설치 정리 목록에도 들어간다(`fresh-install`). */
export const BIOMETRIC_KEY_ALIAS = 'korpay.biometric.login';

type FailureStatus = Exclude<SignResult['status'], 'signed'>;

/** 라이브러리 오류 코드(iOS `ReactNativeBiometricsError`, Android `mapBiometricPromptErrorCode` 등) → 앱 결과. 없는 코드는 `failed`. */
const FAILURE_BY_CODE: Readonly<Record<string, FailureStatus>> = {
  USER_CANCEL: 'cancelled',
  USER_CANCELED: 'cancelled',
  USER_FALLBACK: 'cancelled',
  SYSTEM_CANCEL: 'cancelled',
  SYSTEM_CANCELED: 'cancelled',
  BIOMETRY_LOCKOUT: 'lockedOut',
  BIOMETRY_LOCKOUT_PERMANENT: 'lockedOut',
  TOUCH_ID_LOCKOUT: 'lockedOut',
  FACE_ID_LOCKOUT: 'lockedOut',
  BIOMETRIC_LOCKOUT: 'lockedOut',
  BIOMETRIC_LOCKOUT_PERMANENT: 'lockedOut',
  // 키가 없거나 쓸 수 없다. Android의 `KeyPermanentlyInvalidatedException`(생체 등록 변경)은 서명 준비(`initSign`) 단계의
  // `SIGNATURE_CREATION_FAILED`로 온다. 그 밖의 서명 생성 실패도 이 키로는 다시 서명할 수 없으므로 같은 복구(재등록)로 보낸다.
  KEY_NOT_FOUND: 'invalidated',
  KEY_ACCESS_FAILED: 'invalidated',
  INVALID_KEY_TYPE: 'invalidated',
  BIOMETRY_CURRENT_SET_CHANGED: 'invalidated',
  SIGNATURE_CREATION_FAILED: 'invalidated',
  BIOMETRY_NOT_AVAILABLE: 'unavailable',
  BIOMETRY_NOT_ENROLLED: 'unavailable',
  BIOMETRY_DISCONNECTED: 'unavailable',
  TOUCH_ID_NOT_AVAILABLE: 'unavailable',
  TOUCH_ID_NOT_ENROLLED: 'unavailable',
  FACE_ID_NOT_AVAILABLE: 'unavailable',
  FACE_ID_NOT_ENROLLED: 'unavailable',
  PASSCODE_NOT_SET: 'unavailable',
  BIOMETRIC_NOT_AVAILABLE: 'unavailable',
  BIOMETRIC_UNAVAILABLE: 'unavailable',
  NO_BIOMETRICS_ENROLLED: 'unavailable',
  NO_BIOMETRIC_HARDWARE: 'unavailable',
};

/** 잠금을 뜻하는 가용성 오류 코드(`isSensorAvailable`). */
const LOCKOUT_CODES = new Set(['BIOMETRY_LOCKOUT', 'BIOMETRY_LOCKOUT_PERMANENT', 'TOUCH_ID_LOCKOUT', 'FACE_ID_LOCKOUT']);

async function sensorState(): Promise<{ available: boolean; lockedOut: boolean }> {
  try {
    const info = await isSensorAvailable({ biometricStrength: BiometricStrength.Strong });
    return { available: info.available, lockedOut: LOCKOUT_CODES.has(info.errorCode ?? '') };
  } catch {
    return { available: false, lockedOut: false };
  }
}

/**
 * iOS Secure Enclave 서명은 Face ID를 여러 번 틀려 잠기면 `AUTHENTICATION_FAILED`(errSecAuthFailed)로만 끝난다.
 * 그때 실제 잠금인지는 LAContext 가용성(`isSensorAvailable`의 lockout 오류)으로 가린다.
 */
async function classifyFailure(errorCode: string | undefined): Promise<FailureStatus> {
  const mapped = FAILURE_BY_CODE[errorCode ?? ''];
  if (mapped) return mapped;
  if (errorCode === 'AUTHENTICATION_FAILED' && (await sensorState()).lockedOut) return 'lockedOut';
  return 'failed';
}

/** 프롬프트 없이 읽는 생체 가용성. `unavailable`은 생체 미등록·하드웨어 없음·기기 암호 없음. */
export type BiometricAvailability = 'available' | 'lockedOut' | 'unavailable';

export const biometricKey = {
  /** Class 3 생체(iOS Face ID·Touch ID)가 등록돼 있고 지금 쓸 수 있는가. OS 잠금 중이면 `false`. */
  isAvailable: async (): Promise<boolean> => (await sensorState()).available,

  /** `isAvailable`에 이유(OS 잠금인지)를 더한 값. 설정 화면이 토글을 쓸 수 없는 이유를 보여 줄 때 쓴다. */
  availability: async (): Promise<BiometricAvailability> => {
    const { available, lockedOut } = await sensorState();
    if (available) return 'available';
    return lockedOut ? 'lockedOut' : 'unavailable';
  },

  /*
   * 키가 아직 유효한지(생체 정보 변경으로 무효화되지 않았는지)는 프롬프트 없이 알 수 없다(0.17.1 소스 확인):
   * `validateKeyIntegrity`는 사용자 인증이 필요한 키에 서명 시험용 생체 프롬프트를 띄운다(Android `BiometricPrompt`,
   * iOS는 domain state가 바뀐 경우만 프롬프트 없이 실패하고 그 외에는 서명 시험). 그래서 앱은 `hasKey` + SecureStore 표식으로만
   * 판단하고, 무효화는 로그인 생체 단계의 `sign` 결과(`invalidated`)로 처음 안다.
   */

  hasKey: async (): Promise<boolean> => {
    try {
      return await keyExists(BIOMETRIC_KEY_ALIAS);
    } catch {
      return false;
    }
  },

  deleteKey: async (): Promise<void> => {
    await deleteKeys(BIOMETRIC_KEY_ALIAS);
  },

  /**
   * 지금 키의 공개키(SPKI DER, base64url)를 프롬프트 없이 읽는다. 키 ID를 저장하기 전에 등록한 키의 키 ID를 채울 때 쓴다.
   * 0.17.1 `getPublicKey`: Android는 항상 읽히고, iOS는 생체에 묶인 키를 Keychain이 거부할 수 있다(`KEY_REQUIRES_AUTHENTICATION`). 읽지 못하면 `null`.
   */
  readPublicKey: async (): Promise<string | null> => {
    try {
      return toBase64Url((await getPublicKey(BIOMETRIC_KEY_ALIAS)).publicKey);
    } catch {
      return null;
    }
  },

  /** 이전 키를 지우고(라이브러리가 같은 별칭을 교체) 새 키를 만든다. 공개키는 X.509 SPKI DER, base64url. 실패(생체 미등록 등)는 예외. */
  createKey: async (): Promise<{ publicKeySpki: string }> => {
    const { publicKey } = await createKeys(BIOMETRIC_KEY_ALIAS, 'ec256', BiometricStrength.Strong, false, false);
    return { publicKeySpki: toBase64Url(publicKey) };
  },

  /** 생체 프롬프트 → 하드웨어 안에서 `data`(UTF-8)를 서명. 예외 없이 결과로 돌려준다. */
  sign: async (data: string, prompt: { title: string; subtitle: string; cancelLabel: string }): Promise<SignResult> => {
    try {
      const result = await signWithOptions({
        keyAlias: BIOMETRIC_KEY_ALIAS,
        data,
        promptTitle: prompt.title,
        promptSubtitle: prompt.subtitle,
        cancelButtonText: prompt.cancelLabel,
        biometricStrength: BiometricStrength.Strong,
        disableDeviceFallback: true,
      });
      if (result.success && result.signature) return { status: 'signed', derSignature: result.signature };
      return { status: await classifyFailure(result.errorCode) };
    } catch {
      return { status: 'failed' };
    }
  },
};
