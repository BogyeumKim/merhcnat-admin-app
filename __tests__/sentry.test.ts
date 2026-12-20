// Sentry 보고 정책: 서버 traceId 형식, 이벤트/breadcrumb 분류, 보내기 전 정리(헤더·본문·쿼리·사용자·토큰).
import type { Event } from '@sentry/react-native';

import { isSentryEvent, scrubBreadcrumb, scrubEvent, supportCodeOf, toServerTraceId } from '@/shared/observability/sentry-policy';

test('X-Request-Id는 소문자 hex 32자만 받는다', () => {
  const valid = '0af7651916cd43dd8448eb211c80319c';
  expect(toServerTraceId(valid)).toBe(valid);
  const bad = [null, '', valid.toUpperCase(), `${valid}0`, valid.slice(1), `${valid.slice(1)}g`, ` ${valid.slice(1)}`];
  expect(bad.filter((id) => toServerTraceId(id) !== undefined)).toEqual([]);
});

test('5xx(점검 제외)와 INVALID_RESPONSE만 이벤트', () => {
  const events = [
    [500, 'UNKNOWN'], // INTERNAL_ERROR는 UNKNOWN으로 매핑된다
    [503, 'SESSION_STORE_UNAVAILABLE'],
    [502, 'UNKNOWN'], // 프록시 HTML 5xx
    [200, 'INVALID_RESPONSE'],
  ] as const;
  const breadcrumbs = [
    [400, 'UNKNOWN'], // INVALID_INPUT 등 모르는 코드
    [403, 'FORBIDDEN'],
    [404, 'UNKNOWN'],
    [429, 'UNKNOWN'], // WAF HTML
    [401, 'SESSION_EXPIRED'],
    [400, 'INVALID_CREDENTIALS'],
    [503, 'MAINTENANCE'],
    [0, 'TIMEOUT'],
    [0, 'NETWORK_ERROR'],
  ] as const;
  expect(events.filter(([status, code]) => !isSentryEvent({ status, code }))).toEqual([]);
  expect(breadcrumbs.filter(([status, code]) => isSentryEvent({ status, code }))).toEqual([]);
});

const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.c2lnbmF0dXJl';

test('이벤트에서 헤더·본문·쿼리·사용자·토큰을 지운다', () => {
  const event = scrubEvent({
    user: { id: 'merchant-0001' },
    request: {
      url: 'https://api.example.test/api/home/summary?from=2026-01-01#x',
      method: 'GET',
      headers: { Authorization: `Bearer ${jwt}` },
      data: { password: 'dummy' },
      query_string: 'from=2026-01-01',
      cookies: { session: 'dummy' },
    },
    contexts: { device: { id: 'install-0001', model: 'test' } },
    extra: { deviceSecret: 'dummy', otpCode: '123456', note: `token ${jwt}` },
  });
  expect(event.request).toEqual({ url: 'https://api.example.test/api/home/summary', method: 'GET' });
  expect(event.user).toBeUndefined();
  expect(event.contexts).toEqual({ device: { model: 'test' } });
  expect(event.extra).toEqual({ note: 'token [Filtered]' });
  expect(JSON.stringify(event)).not.toMatch(/Bearer|dummy|merchant-0001|from=/);
});

test('breadcrumb에서 쿼리·헤더·본문을 지우고 API 요약은 남긴다', () => {
  const fetchCrumb = scrubBreadcrumb({
    category: 'fetch',
    data: { method: 'POST', url: 'https://api.example.test/api/auth/login?x=1', status_code: 400, headers: { Authorization: 'Bearer x' }, request_body: '{}' },
  });
  expect(fetchCrumb.data).toEqual({ method: 'POST', url: 'https://api.example.test/api/auth/login', status_code: 400 });

  const apiCrumb = { category: 'api', data: { method: 'GET', path: '/api/home/summary', status: 500, code: 'UNKNOWN', server_trace_id: '0af7651916cd43dd8448eb211c80319c' } };
  expect(scrubBreadcrumb(apiCrumb)).toEqual(apiCrumb);
});

test('사용자는 UUID id 하나만 남긴다', () => {
  const id = '3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c';
  const event = scrubEvent({ user: { id, ip_address: '192.0.2.1', email: 'dummy@example.test', username: 'merchant-0001', geo: { city: 'X' } } });
  expect(event.user).toEqual({ id });
  expect(['merchant-0001', '', `${id}0`, 12345].filter((bad) => scrubEvent({ user: { id: bad } }).user !== undefined)).toEqual([]);
  expect(scrubEvent({ user: { ip_address: '{{auto}}' } }).user).toBeUndefined();
});

test('문의 코드: 이벤트 ID 앞 8글자를 support_code 태그로 단다', () => {
  const event_id = '0af7651916cd43dd8448eb211c80319c';
  expect(supportCodeOf(event_id)).toBe('0af76519');
  expect(scrubEvent({ event_id, tags: { api_code: 'UNKNOWN' } }).tags).toEqual({ api_code: 'UNKNOWN', support_code: '0af76519' });
  expect(scrubEvent<Event>({}).tags).toBeUndefined();
});
