import { type NativeModule, requireOptionalNativeModule } from 'expo';

/**
 * 생체 로그인 키의 앱 쪽 인터페이스. 생체로만 풀리는 하드웨어 EC P-256 키를 만들고, 서버 payload를 생체 프롬프트 안에서 서명한다.
 * 요구 사항(백엔드가 무엇이든): iOS Secure Enclave(`.privateKeyUsage` + `.biometryCurrentSet`), Android Keystore
 * (`BIOMETRIC_STRONG`, 매 사용 인증, 생체 정보 변경 시 무효), 기기 암호 폴백 없음, 개인키는 하드웨어 밖으로 나오지 않음.
 * 공개키는 X.509 SPKI DER, 서명은 SHA256withECDSA DER, 둘 다 base64url(패딩 없음).
 *
 * 네이티브 백엔드(로컬 모듈 또는 라이브러리)는 사용자 결정 대기다. 앱의 다른 코드는 이 파일의 `biometricKey`만 쓰므로
 * 백엔드를 바꿀 때는 이 파일만 고친다. 백엔드가 없는 빌드에서는 생체 로그인을 제안하지 않을 뿐 앱은 그대로 동작한다.
 * 서명·공개키·payload는 로그로 남기지 않는다.
 */
export type SignResult =
  | { status: 'signed'; /** SHA256withECDSA DER 서명, base64url */ signature: string }
  /** 사용자가 닫음(시스템·다른 앱이 끊은 경우 포함). */
  | { status: 'cancelled' }
  /** 키가 없거나 생체 정보가 바뀌어 영구히 쓸 수 없다. 다시 등록해야 한다. */
  | { status: 'invalidated' }
  /** 불일치가 반복돼 OS가 생체를 잠금. 키는 그대로 쓸 수 있다(잠금이 풀리면). */
  | { status: 'lockedOut' }
  /** 생체가 등록돼 있지 않거나 하드웨어를 쓸 수 없다. */
  | { status: 'unavailable' }
  | { status: 'failed' };

/** 네이티브 백엔드가 맞춰야 하는 모양(`BiometricKey` 모듈 이름). */
declare class BiometricKeyModule extends NativeModule {
  isAvailable(): boolean;
  hasKey(alias: string): Promise<boolean>;
  deleteKey(alias: string): Promise<void>;
  createKey(alias: string): Promise<{ publicKeySpki: string }>;
  sign(alias: string, payload: string, promptText: string, cancelLabel: string): Promise<SignResult>;
}

const native = requireOptionalNativeModule<BiometricKeyModule>('BiometricKey');

/** 이 기기에 하나뿐인 생체 로그인 키의 별칭(기기는 계정과 1:1). 재설치 정리 목록에도 들어간다(`fresh-install`). */
export const BIOMETRIC_KEY_ALIAS = 'korpay.biometric.login';

export const biometricKey = {
  /** Class 3 생체(iOS Face ID·Touch ID)가 등록돼 있고 지금 쓸 수 있는가. OS 잠금 중이면 `false`. */
  isAvailable: (): boolean => native?.isAvailable() ?? false,
  hasKey: async (): Promise<boolean> => (await native?.hasKey(BIOMETRIC_KEY_ALIAS)) ?? false,
  deleteKey: async (): Promise<void> => {
    await native?.deleteKey(BIOMETRIC_KEY_ALIAS);
  },
  /** 이전 키를 지우고 새 키를 만든다. 실패(생체 미등록 등)는 예외. */
  createKey: async (): Promise<{ publicKeySpki: string }> => {
    if (!native) throw new Error('Biometric key backend unavailable');
    return native.createKey(BIOMETRIC_KEY_ALIAS);
  },
  /** 생체 프롬프트 → 하드웨어 안에서 서명. 예외 없이 결과로 돌려준다. */
  sign: async (payload: string, prompt: { title: string; cancelLabel: string }): Promise<SignResult> => {
    if (!native) return { status: 'unavailable' };
    try {
      return await native.sign(BIOMETRIC_KEY_ALIAS, payload, prompt.title, prompt.cancelLabel);
    } catch {
      return { status: 'failed' };
    }
  },
};
