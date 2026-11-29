import { z } from 'zod';

import type { AppPlatform } from '@/shared/api/client';
import type { Language } from '@/shared/i18n';

/**
 * 앱 ↔ 웹 브리지 계약 (version 1). 형태: `{ type, version: 1, id?, payload }` JSON 문자열.
 * 웹 쪽 정의: korpay-merchant-web `src/shared/bridge/messages.ts`. 한쪽을 바꾸면 다른 쪽과 `docs/architecture/webview.md` 표를 함께 고친다.
 * 웹 → 앱 메시지는 출처를 보장할 수 없다: 모두 이 스키마로 검증하고, 모르는 type·형식이 틀린 메시지는 버린다.
 */
export const BRIDGE_VERSION = 1;

/** 웹이 열어 달라고 할 수 있는 네이티브 화면(허용 목록). 모르는 값은 스키마가 버린다. */
export const NATIVE_SCREENS = ['settings'] as const;
export type NativeScreen = (typeof NATIVE_SCREENS)[number];

const envelope = <TType extends string, TPayload extends z.ZodType>(type: TType, payload: TPayload) =>
  z.object({
    type: z.literal(type),
    version: z.literal(BRIDGE_VERSION),
    id: z.string().max(64).optional(),
    payload,
  });

const empty = z.object({});

// ---------- 웹 → 앱 ----------

const webMessageSchema = z.discriminatedUnion('type', [
  envelope('bridge.ready', z.object({ webVersion: z.string().max(32) })),
  envelope('auth.request', empty),
  envelope('auth.unauthorized', z.object({ code: z.string().max(64), gen: z.number().int().nonnegative() })),
  envelope('auth.signOutRequest', empty),
  envelope('session.activity', z.object({ at: z.number().int().nonnegative() })),
  envelope('nav.state', z.object({ path: z.string().max(2048), canGoBack: z.boolean() })),
  envelope(
    'api.blocking',
    z.object({
      code: z.enum(['MAINTENANCE', 'UPDATE_REQUIRED']),
      data: z
        .object({
          startedAt: z.string().max(64).optional(),
          endsAt: z.string().max(64).optional(),
          minAppVersion: z.string().max(32).optional(),
        })
        .optional(),
    }),
  ),
  envelope('error.report', z.object({ code: z.string().max(64) })),
  envelope('nav.openNative', z.object({ screen: z.enum(NATIVE_SCREENS) })),
]);

export type WebMessage = z.infer<typeof webMessageSchema>;
export type WebMessageOf<T extends WebMessage['type']> = Extract<WebMessage, { type: T }>;

/** 웹이 보낸 문자열을 검증한다. JSON이 아니거나 계약에 없는 메시지는 `null`(내용은 로그에 남기지 않는다). */
export function parseWebMessage(raw: string): WebMessage | null {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = webMessageSchema.safeParse(json);
  return parsed.success ? parsed.data : null;
}

// ---------- 앱 → 웹 ----------

type AppPayloads = {
  'auth.token': {
    token: string;
    gen: number;
    reason: 'initial' | 'rotated';
    locale: Language;
    appVersion: string | null;
    appPlatform: AppPlatform | null;
    /**
     * 로그인 계정 유형(`features/auth` `UserType`: 0·1·2·3·4·5·9), 모르면 `null`. 웹의 화면 분기 전용이며
     * 권한 판단은 서버가 한다. `shared`는 `features`를 import하지 않으므로 숫자로 둔다 (2026-11-29 추가, 하위 호환).
     */
    userType: number | null;
  };
  'auth.cleared': Record<string, never>;
  'nav.back': Record<string, never>;
  'tab.reselect': Record<string, never>;
  prefs: {
    hideAmounts: boolean;
    /** iOS만: Android는 WebView `textZoom`이 시스템 글꼴 배율을 적용한다(이중 적용 방지). */
    fontScale?: number;
    colorScheme?: 'light' | 'dark' | null;
    locale?: Language;
  };
};

export type AppMessageType = keyof AppPayloads;
export type AppMessage = {
  [T in AppMessageType]: { type: T; payload: AppPayloads[T]; id?: string };
}[AppMessageType];

export const serializeAppMessage = ({ type, payload, id }: AppMessage): string =>
  JSON.stringify({ type, version: BRIDGE_VERSION, ...(id ? { id } : null), payload });
