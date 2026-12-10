import { z } from 'zod';

import { apiJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { loadDeviceSecret } from '../model/device-secret';

/**
 * 이 기기의 푸시 상태. 둘 중 하나만 보낸다(둘 다 보내면 서버 400 `BAD_REQUEST`).
 * - `{ expoPushToken }`: 알림 허용. `ExponentPushToken[...]`을 저장하거나 갱신한다(서버는 토큰 존재로 "알림 허용"을 판단).
 * - `{ pushEnabled: false }`: 알림 꺼짐(OS 권한 없음). 서버가 이 기기의 푸시 토큰을 지운다(이미 비어 있어도 200).
 * `expoPushToken: null`은 지우지 않으므로 쓰지 않는다.
 */
export type DeviceUpdate = { expoPushToken: string } | { pushEnabled: false };

const deviceUpdatedSchema = z.looseObject({ updated: z.literal(true) });

/**
 * `POST /api/devices/me` (Bearer): 서버가 보낸 필드만 이 기기의 행(어느 기기인지는 토큰의 claim으로 판단)에
 * 반영한다: 200 `{ updated: true }`. 실패(400 `PUSH_TOKEN_INVALID`·`DEVICE_NOT_FOUND`·`DEVICE_NOT_VERIFIED`·`DEVICE_REQUIRED`·`BAD_REQUEST`, 401)는
 * 클라이언트가 `ApiError`로 던진다.
 */
export async function updateDevice(update: DeviceUpdate): Promise<void> {
  // 개발 전용 대역(`EXPO_PUBLIC_API_MOCK=1`): mock 세션에는 실제 토큰이 없어 서버라면 401로 답한다.
  if (__DEV__ && env.apiMock) return;
  // 서버가 이 기기를 확인하려면 비밀키가 필요하다(없으면 400, 틀리면 400 DEVICE_NOT_VERIFIED). 없으면 보내지 않는다.
  const deviceSecret = await loadDeviceSecret();
  if (!deviceSecret) return;
  await apiJson('/api/devices/me', deviceUpdatedSchema, { method: 'POST', body: { deviceSecret, ...update } });
}
