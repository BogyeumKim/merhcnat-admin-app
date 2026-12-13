import * as Application from 'expo-application';
import { z } from 'zod';

import { APP_PLATFORM, type AppPlatform } from '@/shared/config/app-platform';
import { env } from '@/shared/config/env';
import { getCurrentLanguage } from '@/shared/i18n';
import { reportApiFailure, reportApiSuccess } from '@/shared/observability/sentry';
import { toServerTraceId } from '@/shared/observability/sentry-policy';

import { ApiError, isApiError, toErrorCode } from './errors';
import { markSessionActivity } from './session-activity';
import { getAccessToken, getSessionGeneration, notifyUnauthorized, setAccessToken } from './session-token';

/** 스펙: 서버 응답이 10초를 넘으면 네트워크 오류와 똑같이 처리한다(`TIMEOUT`). */
const TIMEOUT_MS = 10_000;

/**
 * 서버의 버전 차단(403 `UPDATE_REQUIRED`)용 요청 헤더. 서버는 `X-App-Version`(엄격한 major.minor.patch)과 `X-App-Platform`이
 * 함께 오거나 둘 다 없어야 하며, 한쪽만 있거나 형식이 틀리면 400 `BAD_REQUEST`다. 그래서 설치 버전을 그 형식으로 읽지 못하면
 * (일부 개발 환경에서 `null`) 둘 다 보내지 않는다. 앱 실행 중 바뀌지 않으므로 모듈 로드 때 한 번만 만든다.
 */
/** 헤더와 WebView 브리지(`auth.token`의 `appVersion`/`appPlatform`)가 같은 값을 쓴다. 형식에 맞지 않으면 둘 다 `null`. */
export const APP_VERSION_INFO = ((): { appVersion: string; appPlatform: AppPlatform } | { appVersion: null; appPlatform: null } => {
  const appVersion = Application.nativeApplicationVersion;
  if (!appVersion || !/^\d+\.\d+\.\d+$/.test(appVersion)) return { appVersion: null, appPlatform: null };
  return { appVersion, appPlatform: APP_PLATFORM };
})();

const APP_VERSION_HEADERS: Readonly<Record<string, string>> =
  APP_VERSION_INFO.appVersion === null
    ? {}
    : { 'X-App-Version': APP_VERSION_INFO.appVersion, 'X-App-Platform': APP_VERSION_INFO.appPlatform };

type RequestOptions = {
  /** 서버는 GET·POST·DELETE만 허용한다(그 밖은 405, 2026-12-10 서버 계약). */
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /**
   * `false`면 토큰을 실은 요청의 401이어도 세션 종료(`notifyUnauthorized`)를 부르지 않는다. 사용자가 시작한 로그아웃(`POST /api/auth/logout`)
   * 전용: 어차피 로컬 로그아웃이 이어지므로 "로그아웃됐어요" 안내(`sessionEnded`)를 띄우지 않는다. 기본값 `true`.
   */
  endSessionOnUnauthorized?: boolean;
};

/**
 * 성공(200)은 envelope 없이 DTO가 곧 본문이다(로그인 단계 API는 본문 `step`으로 다음 단계를 고른다, `apiJson`).
 * 실패(4xx/5xx)만 RFC 9457 ProblemDetail(`application/problem+json`: `type`·`title`·`status`·`detail` + 확장 `code`·`data?`)이며 status로 크게 나눈 뒤 `code`로 구분한다:
 * 400 입력·업무 오류, 401 인증·세션, 403 `UPDATE_REQUIRED`/`FORBIDDEN`, 503 점검·세션 저장소, 500.
 * `data`는 부가 정보(`remainingAttempts`, `retryAfterSeconds`, 점검 기간)를 담는다. `detail`은 로그용이며 화면에 보여주지 않는다(문구는 `code` 번역).
 */
const errorEnvelopeSchema = z.looseObject({
  code: z.string().optional(),
  detail: z.string().optional(),
  // 서버는 부가 정보가 없으면 `data: null`을 보낼 수 있다: null을 거부하면 서버 `code`가 버려지고 `UNKNOWN`이 된다.
  data: z.record(z.string(), z.unknown()).nullish(),
});

function toApiError(response: Response, json: unknown): ApiError {
  const retryAfter = Number(response.headers.get('Retry-After'));
  const retryExtras = Number.isFinite(retryAfter) && retryAfter > 0 ? { retryAfterSeconds: retryAfter } : {};

  // 프록시나 CDN이 HTML로 응답할 수 있다: envelope가 아니면 503만 점검으로 보고 그 외는 알 수 없는 오류다.
  // 403은 envelope `code`로만 필수 업데이트로 본다(프록시·WAF의 403 HTML을 업데이트 화면으로 보내지 않는다).
  // envelope가 있으면 서버 `code` 그대로 매핑된다: 같은 503이라도 `MAINTENANCE`(점검 화면)와 `SESSION_STORE_UNAVAILABLE`(토스트·재시도)을 구분한다.
  const parsed = errorEnvelopeSchema.safeParse(json);
  if (!parsed.success) {
    return new ApiError({ status: response.status, code: response.status === 503 ? 'MAINTENANCE' : 'UNKNOWN', extras: retryExtras });
  }

  const { code, detail, data } = parsed.data;
  return new ApiError({
    status: response.status,
    code: toErrorCode(code),
    message: detail,
    extras: { ...(data ?? {}), ...retryExtras },
  });
}

/**
 * `expo/fetch`는 중단된 요청을 일반 `FetchError`로 보고한다(이유는 `cause`에 있고 오류 `name`은
 * 그냥 "Error"). 따라서 신호로 판단한다: 호출자의 중단은 그대로 전달, 발동한 타임아웃은 `TIMEOUT`,
 * 그 외는 네트워크 실패다.
 */
function toTransportError(error: unknown, timeout: AbortSignal, caller?: AbortSignal): unknown {
  if (caller?.aborted) return error;
  if (timeout.aborted) return new ApiError({ status: 0, code: 'TIMEOUT' });
  return new ApiError({ status: 0, code: 'NETWORK_ERROR' });
}

type Sent = {
  response: Response;
  /** 요청을 시작한 세션. 발급된 토큰은 적용 시점에도 같은 세션일 때만 쓴다(`apiTokenJson`). */
  generation: number;
  /** 본문 읽기에도 같은 타임아웃이 걸린다: 헤더 뒤 본문이 멈추면 `TIMEOUT`으로 보고한다. */
  timeout: AbortSignal;
  /** 성공 응답 본문이 계약과 다를 때(`INVALID_RESPONSE`) 오류 보고에 같은 요청 정보를 쓴다. */
  report: (error: ApiError) => ApiError;
};

/** JSON 본문을 읽는다. 파싱 실패는 `null`(호출자가 `INVALID_RESPONSE`로 처리), 타임아웃으로 끊긴 본문은 `TIMEOUT`. */
async function readJson(response: Response, timeout: AbortSignal): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    if (timeout.aborted) throw new ApiError({ status: 0, code: 'TIMEOUT' });
    return null;
  }
}

/**
 * 전역 `fetch`(`expo/fetch`)로 요청을 보낸다: bearer 토큰, 언어, 앱 버전·플랫폼(`X-App-Version`/`X-App-Platform`)을 붙이고 실패를 `ApiError`로 정규화한다.
 * 일반 응답은 토큰을 싣지 않는다(유휴 연장은 서버가 같은 토큰으로 처리): 토큰은 `apiTokenJson`만 적용한다.
 */
async function send(path: string, options: RequestOptions): Promise<Sent> {
  const generation = getSessionGeneration();
  const token = getAccessToken();
  const headers = new Headers({
    Accept: 'application/json, application/problem+json',
    'Accept-Language': getCurrentLanguage(),
    ...APP_VERSION_HEADERS,
  });
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

  // 오류 보고: 쿼리 없는 경로와, 서버가 준 형식 맞는 `X-Request-Id`(서버 traceId)만 싣는다. 실패는 모두 breadcrumb, 이벤트 여부는 정책이 정한다.
  const summaryOf = (status: number, response?: Response) => ({
    method: options.method ?? 'GET',
    path: path.split('?')[0],
    status,
    serverTraceId: toServerTraceId(response?.headers.get('X-Request-Id') ?? null),
  });
  const report = (error: ApiError, response?: Response): ApiError => {
    reportApiFailure({ ...summaryOf(error.status, response), code: error.code });
    return error;
  };

  let response: Response;
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
    });
  } catch (error) {
    const transportError = toTransportError(error, timeout, options.signal);
    // 호출자가 취소한 요청은 실패가 아니다.
    if (isApiError(transportError)) report(transportError);
    throw transportError;
  }

  // 요청이 진행 중인 동안 세션이 끝났을 수 있다: 그 응답이 새 상태를 건드려서는 안 된다.
  const sameSession = generation === getSessionGeneration();

  if (!response.ok) {
    const error = report(toApiError(response, await readJson(response, timeout)), response);
    // 401(SESSION_REPLACED, SESSION_EXPIRED, UNAUTHORIZED)만 세션을 끝낸다. 403 FORBIDDEN, 503 SESSION_STORE_UNAVAILABLE은 토큰을 유지한다.
    if (response.status === 401 && token && sameSession && options.endSessionOnUnauthorized !== false) {
      notifyUnauthorized(error.code);
    }
    throw error;
  }
  reportApiSuccess(summaryOf(response.status, response));
  // 토큰을 실은 성공 응답은 서버가 세션 유휴 시간을 늘렸다는 뜻이다.
  if (token && sameSession) markSessionActivity();
  return { response, generation, timeout, report: (error) => report(error, response) };
}

/** 성공 본문을 읽어 `schema`로 검증한다. 성공은 200만 쓰므로 다른 2xx나 스키마와 맞지 않는 본문은 `INVALID_RESPONSE`다. */
async function receiveJson<T>({ response, timeout, report }: Sent, schema: z.ZodType<T>): Promise<T> {
  if (response.status !== 200) throw report(new ApiError({ status: response.status, code: 'INVALID_RESPONSE' }));
  const parsed = schema.safeParse(await readJson(response, timeout));
  if (!parsed.success) throw report(new ApiError({ status: response.status, code: 'INVALID_RESPONSE' }));
  return parsed.data;
}

/**
 * JSON API 호출: 200 본문(DTO)을 `schema`로 검증해 돌려준다. 실패는 `send`가 envelope `code`의 `ApiError`로 던진다.
 * 로그인 단계 API는 `schema`에 본문 `step`을 넣어 분기한다. 토큰은 다루지 않는다.
 */
export async function apiJson<T>(path: string, schema: z.ZodType<T>, options: RequestOptions = {}): Promise<T> {
  return receiveJson(await send(path, options), schema);
}

/**
 * 새 토큰을 발급하는 엔드포인트 전용 `apiJson`(로그인 완료: login·otp/verify·password/temp, 그리고 POST /api/users/me/password).
 * 토큰은 본문 최상위 `accessToken`으로 온다. 바로 적용하지 않고 `adoptIssuedToken`을 돌려준다: 호출자가 응답 전체
 * (`step`별 스키마, `deviceSecret` 저장)를 수락한 뒤 검증된 토큰으로 한 번 부른다. 거부된 응답이 토큰을 남기면 안 되기 때문이다.
 * 요청 이후 로그아웃했으면(세션 세대가 다르면) 적용하지 않는다: 늦게 온 응답이 로그아웃된 세션을 되살리지 못한다.
 * 호출자가 `signal`로 요청을 중단했으면(예: 사용자가 인증 시트를 닫음) 응답이 이미 왔어도 적용하지 않는다.
 * 이전 계약의 `Access-Token` 응답 헤더는 서버 전환이 끝나 읽지 않는다(2026-11-23).
 */
export async function apiTokenJson<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<{ data: T; adoptIssuedToken: (token: string) => void }> {
  const sent = await send(path, options);
  const data = await receiveJson(sent, schema);
  const adoptIssuedToken = (token: string) => {
    if (options.signal?.aborted) return;
    if (sent.generation === getSessionGeneration()) setAccessToken(token);
  };
  return { data, adoptIssuedToken };
}
