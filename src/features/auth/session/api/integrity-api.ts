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
