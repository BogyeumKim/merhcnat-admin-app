import { env } from '@/shared/config/env';

/**
 * 주소의 출처(`scheme://host[:port]`, 표준 `URL.origin`: 소문자, 기본 포트 생략). 출처가 없는 주소(`javascript:`, `data:`)와
 * 해석할 수 없는 주소는 `null`.
 * 원문이 그 출처 그대로 시작할 때만 인정한다: 표준 해석이 고쳐 주는 주소(앞 공백·줄바꿈, `\`, 사용자 정보 `a@`, `:443`)는
 * 거부해 이전 문자열 비교보다 느슨해지지 않게 한다(`scripts/check-bridge.mjs`의 공격 입력 표).
 */
export function originOf(url: string): string | null {
  let origin: string;
  try {
    origin = new URL(url).origin;
  } catch {
    return null;
  }
  if (origin === 'null') return null;
  const rest = url.slice(origin.length);
  return url.slice(0, origin.length).toLowerCase() === origin && (rest === '' || '/?#'.includes(rest.charAt(0))) ? origin : null;
}

/** 웹 SPA의 유일한 허용 출처. WebView 이동·메시지 수신·토큰 전송이 모두 이 값과 정확히 같을 때만 허용된다. */
export const WEB_ORIGIN = originOf(env.webBaseUrl) ?? '';

/** 웹 SPA 기준 주소(출처 + 기준 경로 `/web`, 끝 `/` 없음). 브리지 경로(`/menu/faq`)는 기준 경로 없이 오가고 주소를 만들 때만 붙인다. */
const WEB_BASE = WEB_ORIGIN && `${WEB_ORIGIN}${new URL(env.webBaseUrl).pathname.replace(/\/$/, '')}`;

export const isWebOrigin = (url: string | undefined): boolean => url !== undefined && WEB_ORIGIN !== '' && originOf(url) === WEB_ORIGIN;

/**
 * 웹 경로(`/transactions`, `/transactions/history?period=today`)의 전체 주소(기준 경로 포함). `query`(테마·언어)는 경로의 쿼리 뒤에 붙인다.
 * 토큰·개인정보를 붙이지 않는다.
 */
export function webUrl(path: `/${string}`, query?: Readonly<Record<string, string>>): string {
  const search = new URLSearchParams(query).toString();
  if (!search) return `${WEB_BASE}${path}`;
  return `${WEB_BASE}${path}${path.includes('?') ? '&' : '?'}${search}`;
}
