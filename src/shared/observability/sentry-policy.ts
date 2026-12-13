import type { Breadcrumb, Event } from '@sentry/react-native';

import type { ErrorCode } from '@/shared/api/errors';

/** 서버 `X-Request-Id`(OpenTelemetry traceId): 소문자 hex 32자만 받는다. 형식이 다르면 버린다(서버 미배포면 헤더 자체가 없다). */
const SERVER_TRACE_ID = /^[0-9a-f]{32}$/;

export const toServerTraceId = (value: string | null): string | undefined =>
  value !== null && SERVER_TRACE_ID.test(value) ? value : undefined;

/** 5xx라도 이벤트로 보내지 않는 코드(예정된 점검). 나머지 5xx와 `INVALID_RESPONSE`(계약 위반)만 이벤트, 4xx·네트워크·타임아웃은 breadcrumb만. */
const BREADCRUMB_ONLY_5XX = new Set<ErrorCode>(['MAINTENANCE']);

export const isSentryEvent = ({ status, code }: { status: number; code: ErrorCode }): boolean =>
  code === 'INVALID_RESPONSE' || (status >= 500 && !BREADCRUMB_ONLY_5XX.has(code));

/** 값째 지우는 키: 헤더·본문·쿠키·쿼리·사용자, 토큰·비밀번호·인증번호·기기 식별자. */
const DROPPED_KEY =
  /authorization|cookie|token|secret|passw|otp|device_?id|device_app_hash|unique_identifier|^(id|user|headers|body|query_string|request_body|response_body)$/i;
/** URL·경로 뒤 쿼리/프래그먼트를 뗀다(경로는 남긴다). */
const URL_QUERY = /((?:[a-z][a-z0-9+.-]*:\/\/|\/)[^\s?#]*)[?#]\S*/gi;
/** JWT 모양 문자열(로그인 토큰). */
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]*/g;

function scrubValue(value: unknown): unknown {
  if (typeof value === 'string') return value.replace(JWT, '[Filtered]').replace(URL_QUERY, '$1');
  if (Array.isArray(value)) return value.map(scrubValue);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !DROPPED_KEY.test(key))
      .map(([key, item]) => [key, scrubValue(item)]),
  );
}

export const scrubBreadcrumb = (breadcrumb: Breadcrumb): Breadcrumb => scrubValue(breadcrumb) as Breadcrumb;

/** 서버가 준 사용자별 무작위 `analyticsId`(UUID)만 사용자 ID로 보낸다. 다른 형식(로그인 아이디 등)은 버린다. */
const ANALYTICS_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const userOf = (user: Event['user']): Event['user'] =>
  typeof user?.id === 'string' && ANALYTICS_ID.test(user.id) ? { id: user.id } : undefined;

/**
 * JS 오류·성능 이벤트(네이티브 breadcrumb·컨텍스트 병합 뒤)를 보내기 직전에 정리한다. `request`는 쿼리 없는 URL과 메서드만 남긴다.
 * `user`는 UUID `id` 하나만 남긴다(ip·geo·이메일·이름 등은 버림). 문의 코드 태그 `support_code`는 이벤트 ID 앞 8글자(오류 화면에 보이는 값).
 */
export function scrubEvent<T extends Event>(event: T): T {
  const scrubbed = scrubValue(event) as T;
  scrubbed.request = event.request && { url: event.request.url?.replace(URL_QUERY, '$1'), method: event.request.method };
  scrubbed.user = userOf(event.user);
  if (event.event_id) scrubbed.tags = { ...scrubbed.tags, support_code: supportCodeOf(event.event_id) };
  return scrubbed;
}

/** 사용자가 문의할 때 불러 줄 오류 코드: Sentry 이벤트 ID 앞 8글자(Sentry에서 `support_code` 태그로 찾는다). */
export const supportCodeOf = (eventId: string): string => eventId.slice(0, 8);
