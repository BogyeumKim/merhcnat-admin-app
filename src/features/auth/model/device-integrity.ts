import { env } from '@/shared/config/env';

import { requestIntegrityNonce } from '../api/integrity-api';

/** 로그인 `device.integrity`. 서버는 지금 AUDIT 모드라 기록만 한다(ENFORCE에서는 실패 시 400 `DEVICE_INSECURE`). */
export type DeviceIntegrity = { token: string; nonce: string; keyId?: string };

/** 플랫폼 증명 결과. iOS App Attest는 `keyId`(등록한 키)와 assertion(`token`)을 준다. */
type IntegrityAttestation = { token: string; keyId?: string };

/** 2단계에서 Play Integrity(Android, nonce = requestHash)·App Attest(iOS) 구현을 여기에 꽂는다. 쓸 수 없으면 `null`. */
type IntegrityProvider = {
  getIntegrity(nonce: string): Promise<IntegrityAttestation | null>;
};

/**
 * 1단계(2026-11-29): 네이티브 증명이 아직 없어 두 플랫폼 모두 provider가 없다. 2단계는 이 값만 플랫폼 구현으로 바꾼다
 * (로그인 흐름은 그대로). provider가 없으면 nonce도 요청하지 않는다: 쓰지 않을 nonce 때문에 매 로그인에 왕복을 더하지 않는다.
 *
 * TODO(2026-12-02 사용자 지시): provider(Play Integrity·App Attest)를 연결한 뒤 서버 `auth.integrity.mode`를 AUDIT(기록만)에서
 * ENFORCE(차단)로 올린다. 그래야 변조 앱·루팅 기기가 생체 서명을 실시간으로 악용하는 경로까지 막힌다
 * (`docs/architecture/biometric-login.md` "남는 위협", 서버 `DeviceIntegrityService`의 같은 TODO).
 */
const integrityProvider: IntegrityProvider | null = null;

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
  const attestation = await provider.getIntegrity(nonce);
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
  // 개발 mock(`EXPO_PUBLIC_API_MOCK=1`)에는 nonce를 줄 서버가 없다.
  if (!integrityProvider || (__DEV__ && env.apiMock)) return undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BUDGET_MS);
  const timedOut = new Promise<undefined>((resolve) => controller.signal.addEventListener('abort', () => resolve(undefined)));
  try {
    return await Promise.race([attest(integrityProvider, deviceId, controller.signal), timedOut]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
