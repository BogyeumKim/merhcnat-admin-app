import { type NativeModule, requireOptionalNativeModule } from 'expo';
import * as Device from 'expo-device';

import { env } from '@/shared/config/env';
import { withTimeout } from '@/shared/lib/with-timeout';

/**
 * 로컬 Expo 모듈 `modules/device-security`(Kotlin·Swift). 발견한 루팅·탈옥 신호 이름 목록을 돌려준다(비어 있으면 신호 없음).
 * Android: `su-binary`, `root-artifacts`, `root-manager-app`, `test-keys`, `root-mounts`, `writable-system`.
 * iOS(실기기만, 시뮬레이터는 항상 빈 목록): `jailbreak-paths`, `writable-outside-sandbox`, `injected-libraries`, `jailbreak-url-schemes`.
 */
declare class DeviceSecurityModule extends NativeModule {
  getCompromiseSignalsAsync(): Promise<string[]>;
  /** Android만: USB 또는 무선 디버깅이 켜져 있음. iOS와 이 함수 이전 네이티브 빌드에는 없다. */
  isUsbDebuggingEnabled?(): boolean;
}

/** 모듈을 넣기 전에 만든 빌드에서는 `null`: 앱이 죽지 않고 검사를 건너뛴다(`unknown`). */
const native = requireOptionalNativeModule<DeviceSecurityModule>('DeviceSecurity');

/**
 * 시작 시 기기 보안 판정. `insecure`면 보안 위험 기기 화면으로 막는다. `unknown`(검사 없음·실패·시간 초과)은 막지 않고
 * 서버 무결성(Play Integrity / App Attest, 2단계)과 서버의 `DEVICE_INSECURE`에 맡긴다.
 */
export type DeviceSecurityVerdict = 'secure' | 'insecure' | 'unknown';

/** 네이티브 검사는 수십 ms 안에 끝난다. 멈춘 검사가 앱 시작(스플래시)을 붙잡지 않게 하는 상한. */
const CHECK_TIMEOUT_MS = 1500;

let verdict: Promise<DeviceSecurityVerdict> | null = null;

/**
 * 앱 실행마다 한 번만 검사한다(같은 promise를 돌려줌). 결과는 저장하지 않는다(다음 실행에서 다시 검사).
 * 정책
 * - 막는 것: 루팅(su, Magisk·KernelSU·APatch 흔적, 루팅 관리 앱, test-keys, 쓰기 가능한 시스템), 탈옥(Cydia·Sileo 등 경로,
 *   샌드박스 밖 쓰기, 주입된 후킹 라이브러리, 탈옥 앱 URL 스킴). 신호 하나라도 있으면 막는다.
 * - 허용: 개발자 옵션, iOS 개발자 모드(검사하지 않는다). USB·무선 디버깅은 아래 `isUsbDebuggingBlocked`가 따로 막는다.
 * - 에뮬레이터·시뮬레이터: 개발 빌드는 허용(신호는 로그만), 릴리스 빌드는 막는다(자동화·후킹 도구의 주 실행 환경이고
 *   실사용자가 쓸 이유가 없다. 서버 무결성도 에뮬레이터를 통과시키지 않는다).
 * - 개발 전용 `EXPO_PUBLIC_FORCE_INSECURE=1`: 검사 없이 `insecure`(화면 확인용, 릴리스에서는 무시).
 */
export function checkDeviceSecurity(): Promise<DeviceSecurityVerdict> {
  verdict ??= evaluate();
  return verdict;
}

async function evaluate(): Promise<DeviceSecurityVerdict> {
  if (env.forceInsecureDevice) return 'insecure';

  const isVirtual = !Device.isDevice;
  if (isVirtual && !__DEV__) return 'insecure';

  const startedAt = Date.now();
  const signals = await readSignals();
  // 개발 빌드만: 네이티브 검사가 실제로 돌았는지와 걸린 시간(시작 지연)을 확인한다. 신호 이름에는 개인정보가 없다.
  if (__DEV__) {
    const found = signals === null ? 'unavailable' : signals.join(', ') || 'none';
    console.info(`[device-security] signals: ${found} (${Date.now() - startedAt}ms, virtual: ${isVirtual})`);
  }

  if (signals === null) return 'unknown';
  // 에뮬레이터 이미지는 원래 su·test-keys를 가질 수 있다. 개발 중에는 막지 않는다(릴리스는 위에서 이미 차단).
  if (signals.length === 0 || isVirtual) return 'secure';
  return 'insecure';
}

/** 네이티브 신호 목록. 모듈 없음·오류·시간 초과는 `null`(판단 불가). */
async function readSignals(): Promise<string[] | null> {
  if (!native) return null;
  try {
    return (await withTimeout(native.getCompromiseSignalsAsync(), CHECK_TIMEOUT_MS)) ?? null;
  } catch {
    return null;
  }
}

/**
 * USB·무선 디버깅(Android)이 켜져 있어 막아야 하는지. 릴리스 빌드만 막고 개발 빌드(`__DEV__`)는 그대로 둔다(디버깅으로 개발하므로).
 * 이 판단은 여기 한 곳에서만 한다. 시작 시와 포그라운드 복귀마다 부른다(설정 값 두 개 읽기라 동기·저렴). 루팅 신호와 달리
 * 사용자가 끄면 풀리므로 결과를 저장하지 않는다. 개발자 옵션 자체는 보지 않는다(2026-12-20 결정).
 */
export function isUsbDebuggingBlocked(): boolean {
  if (__DEV__) return false;
  try {
    return native?.isUsbDebuggingEnabled?.() === true;
  } catch {
    return false;
  }
}
