import { z } from 'zod';

import { presentationOf, type ErrorPresentation } from './error-presentation';
import type { ApiError } from './errors';

const isoDate = z.iso.datetime({ offset: true });
const nonEmpty = z.string().min(1);
const version = z.string().regex(/^\d+(\.\d+){0,3}$/);

/**
 * 전용 화면으로 보내는 표시 방식. 나머지(`inline`, `toast`)는 화면이 직접 보여준다.
 * `usbDebugging`은 서버 코드가 아니라 기기 검사(`features/app-status`)만 띄운다.
 */
export type BlockingPresentation = Exclude<ErrorPresentation, 'inline' | 'toast'> | 'usbDebugging';

/** 차단 화면이 표시하는 서버 값(모두 선택). URL 파라미터로 넘기지 않고 `shared/model/blocking-payload`에 둔다. */
export type BlockingPayloads = {
  maintenance: { startedAt?: string; endsAt?: string };
  update: { minAppVersion?: string };
  insecure: Record<never, never>;
  locked: { userIdMasked?: string; lockedAt?: string };
  suspended: Record<never, never>;
  usbDebugging: Record<never, never>;
};

/** 보안 위험 기기 화면. 서버(`DEVICE_INSECURE`)와 시작 시 기기 검사(`features/app-status`)가 같은 경로·값을 쓴다. */
export const insecureDeviceRoute = () => ({ kind: 'insecure' as const, href: '/insecure-device' as const, data: {} });

/** USB 디버깅 차단 화면(Android 릴리스). 시작 시와 포그라운드 복귀 시 기기 검사만 띄운다. */
export const usbDebuggingRoute = () => ({ kind: 'usbDebugging' as const, href: '/usb-debugging' as const, data: {} });

/** 서버가 준 선택값(`extras[key]`)을 각각 검증해, 한쪽이 잘못되어도 다른 쪽은 화면에 쓴다. */
function pickExtras<K extends string>(error: ApiError, fields: Record<K, z.ZodType<string>>) {
  const picked: Partial<Record<K, string>> = {};
  for (const key of Object.keys(fields) as K[]) {
    const parsed = fields[key].safeParse(error.extras[key]);
    if (parsed.success) picked[key] = parsed.data;
  }
  return picked;
}

/**
 * 차단 오류(점검, 필수 업데이트, 보안 위험 기기, 계정 잠김, 정지)의 화면 경로와 표시 값. 인증 흐름과 로그인 후 쿼리가 같은 화면으로
 * 보내므로 여기 한 곳에서 만든다. 경로(`href`)에는 파라미터를 싣지 않는다: 외부 링크가 화면 문구를 조작하지 못하게
 * 표시 값(`data`)은 메모리 store로 전달한다(`core/navigation/route-blocking-error.ts`). `inline`/`toast`이면 `null`.
 */
export function blockingErrorRoute(error: ApiError) {
  const kind = presentationOf(error.code);
  switch (kind) {
    case 'maintenance':
      // 503 `MAINTENANCE` `data: { startedAt?, endsAt? }`(ISO-8601 + 오프셋, 둘 다 선택). 서버 `message`는 화면에 쓰지 않는다(문구는 i18n).
      return { kind, href: '/maintenance' as const, data: pickExtras(error, { startedAt: isoDate, endsAt: isoDate }) };
    case 'update':
      // 403 `UPDATE_REQUIRED` `data: { minAppVersion }`: "지금 x → 최신 y" 카드의 y이자 스토어에서 돌아온 뒤 다시 확인할 기준.
      return { kind, href: '/update-required' as const, data: pickExtras(error, { minAppVersion: version }) };
    case 'insecure':
      return insecureDeviceRoute();
    case 'locked':
      return {
        kind,
        href: '/account-locked' as const,
        data: pickExtras(error, { userIdMasked: nonEmpty, lockedAt: isoDate }),
      };
    case 'suspended':
      return { kind, href: '/account-suspended' as const, data: {} };
    case 'inline':
    case 'toast':
      return null;
  }
}

/** 차단 화면으로 보낼 경로와 표시 값(`blockingErrorRoute`의 결과, `insecureDeviceRoute()`, `usbDebuggingRoute()`). */
export type BlockingRoute = NonNullable<ReturnType<typeof blockingErrorRoute>> | ReturnType<typeof usbDebuggingRoute>;
