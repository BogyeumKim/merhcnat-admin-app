import { z } from 'zod';

import { apiJson } from '@/shared/api/client';

/** 서버는 43자 base64url을 준다. 형식만 확인하고 상한은 로그인 `device.integrity.nonce`(64자)에 맞춘다. */
const integrityNonceSchema = z.looseObject({
  nonce: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .max(64),
  expiresInSeconds: z.number().int().positive(),
});

export type IntegrityNonce = z.infer<typeof integrityNonceSchema>;

/**
 * `POST /api/auth/integrity/nonce` (Bearer 없음) `{ deviceId }` → 200 `{ nonce, expiresInSeconds: 300 }`.
 * nonce는 1회용이고 이 `deviceId`에 묶인다: 로그인 `device.deviceId`와 같은 값을 보내고, 로그인 시도마다 새로 받는다.
 * 빈 `deviceId`는 400 `BAD_REQUEST`(`data.fieldErrors`). nonce 값은 로그에 남기지 않는다.
 */
export function requestIntegrityNonce(deviceId: string, signal?: AbortSignal): Promise<IntegrityNonce> {
  return apiJson('/api/auth/integrity/nonce', integrityNonceSchema, { method: 'POST', body: { deviceId }, signal });
}

const attestResultSchema = z.looseObject({ attested: z.boolean() });

/**
 * iOS App Attest 키 등록(키마다 한 번): `POST /api/auth/integrity/attest` (Bearer 없음)
 * `{ deviceId, keyId, nonce, attestation(base64, ≤16384) }` → 200 `{ attested }`. `false`는 서버 검증이 꺼져 있거나 설정이 없거나
 * AUDIT에서 실패한 것: 로그인은 평소대로 진행한다. ENFORCE에서 실패하면 400 `DEVICE_INSECURE`. nonce는 이 요청에서 소진된다.
 */
export function attestAppKey(body: { deviceId: string; keyId: string; nonce: string; attestation: string }) {
  return apiJson('/api/auth/integrity/attest', attestResultSchema, { method: 'POST', body });
}
