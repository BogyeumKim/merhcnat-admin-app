import { env } from '@/shared/config/env';
import { withTimeout } from '@/shared/lib/with-timeout';

import { appAttestAssertion, appAttestSupported } from './app-attest';
import { playIntegrity } from './play-integrity';
import { requestIntegrityNonce } from '../api/integrity-api';

/** 로그인 `device.integrity`. 서버는 지금 AUDIT 모드라 기록만 한다(ENFORCE에서는 실패 시 400 `DEVICE_INSECURE`). */
export type DeviceIntegrity = { token: string; nonce: string; keyId?: string };

/** 플랫폼 증명 결과. iOS App Attest는 `keyId`(등록한 키)와 assertion(`token`)을 준다. */
type IntegrityAttestation = { token: string; keyId?: string };

/** 플랫폼 증명 구현. 쓸 수 없으면 `null`(필드 생략). */
type IntegrityProvider = {
  getIntegrity(nonce: string, deviceId: string): Promise<IntegrityAttestation | null>;
};

/**
 * 2단계(2026-12-13, 서버 main 90c024a 계약):
 * - Android: Play Integrity classic request, 서버 nonce를 그대로 `nonce`로(`play-integrity.ts`). `{ token, nonce }`.
 * - iOS: App Attest. 키 등록은 설치마다 한 번(`POST /api/auth/integrity/attest`), 로그인마다 assertion(`app-attest.ts`). `{ token, nonce, keyId }`.
 * provider가 없으면(시뮬레이터, 모듈 없는 옛 빌드) nonce도 요청하지 않는다: 쓰지 않을 nonce 때문에 매 로그인에 왕복을 더하지 않는다.
 *
 * TODO(2026-12-02 사용자 지시): provider를 연결한 뒤 서버 `auth.integrity.mode`를 AUDIT(기록만)에서 ENFORCE(차단)로 올린다.
 * 그래야 변조 앱·루팅 기기가 생체 서명을 실시간으로 악용하는 경로까지 막힌다(`docs/architecture/biometric-login.md` "남는 위협",
 * 서버 `DeviceIntegrityService`의 같은 TODO). 옛 버전 앱은 `integrity`를 보내지 않으므로 ENFORCE 전에 필수 업데이트를 먼저 건다.
 */
function platformProvider(): IntegrityProvider | null {
  if (playIntegrity) {
    const native = playIntegrity;
    const projectNumber = env.playCloudProjectNumber ?? null;
    return { getIntegrity: async (nonce) => ({ token: await native.requestIntegrityTokenAsync(nonce, projectNumber) }) };
  }
  if (appAttestSupported) return { getIntegrity: (nonce, deviceId) => appAttestAssertion(deviceId, nonce) };
  return null;
}

// 개발 mock(`EXPO_PUBLIC_API_MOCK=1`)에는 nonce를 줄 서버가 없고 Google·Apple도 부르지 않는다.
const integrityProvider: IntegrityProvider | null = __DEV__ && env.apiMock ? null : platformProvider();

/** 서버 길이 상한(초과 시 400). 넘으면 잘라 보내지 않고 통째로 생략한다. */
const MAX_LENGTH = { token: 16_384, nonce: 64, keyId: 256 } as const;

/** 무결성은 로그인을 늦추는 만큼만 쓴다: 이 시간 안에 끝나지 않으면 생략하고 로그인을 진행한다. */
const BUDGET_MS = 5_000;

function withinLimits({ token, nonce, keyId }: DeviceIntegrity): boolean {
  return (
    token.length > 0 &&
    token.length <= MAX_LENGTH.token &&
    nonce.length <= MAX_LENGTH.nonce &&
    (keyId === undefined || (keyId.length > 0 && keyId.length <= MAX_LENGTH.keyId))
  );
}

async function attest(provider: IntegrityProvider, deviceId: string, signal: AbortSignal) {
  const { nonce } = await requestIntegrityNonce(deviceId, signal);
  const attestation = await provider.getIntegrity(nonce, deviceId);
  if (!attestation || signal.aborted) return undefined;
  const integrity: DeviceIntegrity = { token: attestation.token, nonce, ...(attestation.keyId ? { keyId: attestation.keyId } : {}) };
  return withinLimits(integrity) ? integrity : undefined;
}

/**
 * 로그인 시도 한 번에 쓸 `device.integrity`. 시도마다(재시도 포함) 새 nonce를 받는다: 재사용하거나 다른 기기의 nonce면 서버가 실패로 본다.
 * 최선 노력이다: provider가 없거나, nonce 요청·증명이 실패하거나 시간 안에 끝나지 않으면 `undefined`(필드 생략)로 로그인을 막지 않고
 * 오류도 보여주지 않는다. ENFORCE가 켜지면 생략·실패의 처리는 서버가 정한다(`DEVICE_INSECURE` → 보안 위험 기기 화면).
 * 토큰과 nonce는 로그에 남기지 않는다.
 */
export async function collectDeviceIntegrity(deviceId: string): Promise<DeviceIntegrity | undefined> {
  if (!integrityProvider) return undefined;

  // 시간이 지나면(또는 끝나면) 진행 중인 nonce 요청을 끊는다.
  const controller = new AbortController();
  try {
    return await withTimeout(attest(integrityProvider, deviceId, controller.signal), BUDGET_MS);
  } catch {
    return undefined;
  } finally {
    controller.abort();
  }
}
