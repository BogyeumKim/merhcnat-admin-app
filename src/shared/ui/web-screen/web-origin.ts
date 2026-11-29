import { env } from '@/shared/config/env';

/**
 * `scheme://host[:port]`만 잘라낸다(소문자). RN의 `URL`은 `origin`을 보장하지 않아 직접 자른다.
 * `http://web.example@evil.test`처럼 사용자 정보가 붙은 주소는 `@` 뒤까지 잘려 우리 출처와 같아지지 않는다.
 */
export function originOf(url: string): string | null {
  const match = /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i.exec(url);
  return match ? match[0].toLowerCase() : null;
}

/** 웹 SPA의 유일한 허용 출처. WebView 이동·메시지 수신·토큰 전송이 모두 이 값과 정확히 같을 때만 허용된다. */
export const WEB_ORIGIN = originOf(env.webBaseUrl) ?? '';

export const isWebOrigin = (url: string | undefined): boolean => url !== undefined && WEB_ORIGIN !== '' && originOf(url) === WEB_ORIGIN;

/**
 * 웹 경로(`/transactions`, `/transactions/history?period=today`)의 전체 주소. `query`(테마·언어)는 경로의 쿼리 뒤에 붙인다.
 * 토큰·개인정보를 붙이지 않는다.
 */
export function webUrl(path: `/${string}`, query?: Readonly<Record<string, string>>): string {
  const search = query
    ? Object.entries(query)
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&')
    : '';
  if (!search) return `${WEB_ORIGIN}${path}`;
  return `${WEB_ORIGIN}${path}${path.includes('?') ? '&' : '?'}${search}`;
}
