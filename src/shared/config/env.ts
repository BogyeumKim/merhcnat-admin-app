import { z } from 'zod';

const schema = z.object({
  /** 릴리스 빌드는 https만 허용한다(평문 HTTP 차단). 개발 빌드는 로컬 서버용 http도 허용. */
  apiBaseUrl: __DEV__
    ? z.url()
    : z.url({ protocol: /^https$/, error: 'EXPO_PUBLIC_API_BASE_URL must use https:// in release builds' }),
  /**
   * WebView로 여는 웹(거래·정산·전체메뉴 SPA)의 기준 주소: 출처 + 웹 기준 경로(`/web`, API와 같은 도메인을 경로로 나눔, 2026-12-10 서버 결정).
   * 허용 목록은 이 주소의 출처(origin)만 쓴다.
   * 릴리스 빌드는 https만 허용한다(토큰을 넘기는 출처라 평문 HTTP 금지).
   */
  webBaseUrl: __DEV__
    ? z.url()
    : z.url({ protocol: /^https$/, error: 'EXPO_PUBLIC_WEB_BASE_URL must use https:// in release builds' }),
  /** 개발 전용: 네트워크 대신 앱 내 mock에서 인증 응답을 제공한다. 릴리스 빌드에서는 무시된다. */
  apiMock: z.boolean(),
  /** 개발 전용: 로그인 안내 팝업을 fixture에서 제공한다. 릴리스 빌드에서는 무시된다. */
  noticeMock: z.boolean(),
  /** 개발 전용: 시작 시 기기 보안 검사를 "위험"으로 만들어 보안 위험 기기 화면을 확인한다. 릴리스 빌드에서는 무시된다. */
  forceInsecureDevice: z.boolean(),
  /** 개발 전용: 포그라운드 복귀 유휴 로그아웃 기준(초)을 줄여 확인한다(서버 TTL은 그대로). 릴리스 빌드에서는 무시된다. */
  devIdleSeconds: z.number().int().positive().optional(),
  /** 필수 업데이트 화면용 App Store id(숫자). 앱 등록 전에는 없다. Android는 application id에서 스토어 링크를 만든다. */
  iosAppStoreId: z.string().regex(/^\d+$/).optional(),
  /**
   * Android Play Integrity standard request의 Google Cloud 프로젝트 번호(숫자, 공개 값): Play Console → 앱 무결성에 연결된 Cloud 프로젝트의
   * "프로젝트 번호". standard request는 이 값이 필수라 없으면 Android는 무결성을 보내지 않는다(`features/auth/session/model/device-integrity.ts`).
   */
  playCloudProjectNumber: z.string().regex(/^\d+$/).optional(),
  /** Sentry DSN(공개 값, 비밀 아님). 없으면 오류 보고를 켜지 않는다(`shared/observability/sentry.ts`). */
  sentryDsn: z.url().optional(),
});

/**
 * 시작 시 한 번 검증한다. Expo는 리터럴 참조만 인라인하므로 모든 변수를 정적으로 읽는다
 * (`process.env.EXPO_PUBLIC_X`). `process.env[name]`이나 구조 분해는 `undefined`가 된다.
 * `EXPO_PUBLIC_*` 값은 앱을 가진 누구나 읽을 수 있다: 비밀 값을 넣지 않는다.
 */
const parsed = schema.parse({
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
  webBaseUrl: process.env.EXPO_PUBLIC_WEB_BASE_URL,
  apiMock: process.env.EXPO_PUBLIC_API_MOCK === '1',
  noticeMock: process.env.EXPO_PUBLIC_NOTICE_MOCK === '1',
  forceInsecureDevice: __DEV__ && process.env.EXPO_PUBLIC_FORCE_INSECURE === '1',
  devIdleSeconds: __DEV__ && process.env.EXPO_PUBLIC_DEV_IDLE_SECONDS ? Number(process.env.EXPO_PUBLIC_DEV_IDLE_SECONDS) : undefined,
  iosAppStoreId: process.env.EXPO_PUBLIC_IOS_APP_STORE_ID || undefined,
  playCloudProjectNumber: process.env.EXPO_PUBLIC_PLAY_CLOUD_PROJECT_NUMBER || undefined,
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN || undefined,
});

/**
 * 개발 전용: Android 에뮬레이터에서 `localhost`는 에뮬레이터 자신이며 호스트 머신은 `10.0.2.2`다.
 * iOS 시뮬레이터는 호스트 네트워크를 공유하므로 `localhost`가 동작한다. 실제 기기는 PC의 LAN IP를
 * `EXPO_PUBLIC_API_BASE_URL`/`EXPO_PUBLIC_WEB_BASE_URL`에 적어야 한다(`localhost`가 아니므로 그대로 둔다).
 */
function resolveBaseUrl(url: string): string {
  if (!__DEV__ || process.env.EXPO_OS !== 'android') return url;
  const target = new URL(url);
  if (target.hostname !== 'localhost' && target.hostname !== '127.0.0.1') return url;
  target.hostname = '10.0.2.2';
  return target.toString().replace(/\/$/, '');
}

export const env = { ...parsed, apiBaseUrl: resolveBaseUrl(parsed.apiBaseUrl), webBaseUrl: resolveBaseUrl(parsed.webBaseUrl) };
