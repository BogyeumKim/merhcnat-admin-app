import { z } from 'zod';

import type { AppPlatform } from '@/shared/config/app-platform';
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

/** 웹이 열어 달라고 할 수 있는 웹 탭(`nav.openTab`, 허용 목록). 앱 탭 라우트 이름과 같다(`features/web-tabs`의 `WEB_TAB_ROOTS`가 컴파일로 맞춘다). */
export const BRIDGE_WEB_TABS = ['transactions', 'settlement', 'menu'] as const;
export type BridgeWebTab = (typeof BRIDGE_WEB_TABS)[number];

/** 웹 오류 보고(`error.report`) 코드. 모르는 코드는 메시지째 버린다. */
const WEB_ERROR_CODES = ['RENDER_ERROR', 'UNHANDLED_ERROR', 'UNHANDLED_REJECTION', 'CHUNK_LOAD_ERROR', 'API_ERROR'] as const;

/** 가맹점 범위 값의 최대 길이(웹과 같은 한도). */
export const SCOPE_PATH_MAX_LENGTH = 128;

/**
 * 웹 탭끼리 공유하는 가맹점 범위: `"all"` 또는 `"<단계>:<불투명 ID>"`. 영문·숫자·`_`·`-`·`:`만, 128자 이하.
 * 앱은 값의 뜻을 해석하지 않고 그대로 전달만 한다(권한 판단은 서버). 범위 ID는 로그·URL·저장소에 남기지 않는다.
 */
export const scopePathSchema = z
  .string()
  .max(SCOPE_PATH_MAX_LENGTH)
  .regex(/^(?:all|[A-Za-z0-9_-]+:[A-Za-z0-9_:-]+)$/);
export type ScopePath = z.infer<typeof scopePathSchema>;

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
  // 경로·메시지·스택·쿼리는 계약에 없다. `apiStatus`·`apiCode`는 `API_ERROR`에서만.
  envelope(
    'error.report',
    z
      .object({
        code: z.enum(WEB_ERROR_CODES),
        webVersion: z.string().regex(/^[A-Za-z0-9._+-]{1,64}$/),
        apiStatus: z.number().int().min(100).max(599).optional(),
        apiCode: z.string().regex(/^[A-Z_]{1,64}$/).optional(),
      })
      .refine((p) => p.code === 'API_ERROR' || (p.apiStatus === undefined && p.apiCode === undefined)),
  ),
  envelope('nav.openNative', z.object({ screen: z.enum(NATIVE_SCREENS) })),
  envelope('scope.select', z.object({ path: scopePathSchema })),
  // 경로 형식·탭 소속은 앱의 `nav.open` 경로 검사(`tabPathOf` → `webTabOf`)가 본다. 여기서는 길이만 막는다.
  envelope('nav.openTab', z.object({ tab: z.enum(BRIDGE_WEB_TABS), path: z.string().max(512) })),
]);

export type WebMessage = z.infer<typeof webMessageSchema>;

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
  };
  'auth.cleared': Record<string, never>;
  'nav.back': Record<string, never>;
  /** 이 탭 안의 웹 경로(`/transactions/history?period=today`)를 연다. 웹이 다시 검증하고, 거부하면 탭 루트에 머문다. 경로는 로그에 남기지 않는다. */
  'nav.open': { path: string };
  'tab.reselect': Record<string, never>;
  /** 지금 가맹점 범위(`scopePathSchema`). 어느 탭이 `scope.select`를 보내면 열린 모든 탭(보낸 탭 포함)에 보낸다. */
  scope: { path: ScopePath };
  prefs: {
    hideAmounts: boolean;
    /** 시스템 글꼴 배율(0.5–3, iOS·Android). 웹이 루트 글꼴 크기로 적용한다. Android `textZoom`은 100 고정(이중 적용 방지). */
    fontScale?: number;
    colorScheme?: 'light' | 'dark' | null;
    locale?: Language;
  };
};

type AppMessageType = keyof AppPayloads;
export type AppMessage = {
  [T in AppMessageType]: { type: T; payload: AppPayloads[T]; id?: string };
}[AppMessageType];

export const serializeAppMessage = ({ type, payload, id }: AppMessage): string =>
  JSON.stringify({ type, version: BRIDGE_VERSION, ...(id ? { id } : null), payload });
