// 조회는 TanStack Query의 `signal`을 요청까지 넘긴다: 로그아웃(`QueryClient.clear()`)하면 진행 중 요청이 끊긴다. 공지 키는 요청에 실리는 언어를 담는다.
import { QueryClient } from '@tanstack/react-query';

import { fetchHomeSummary } from '@/features/home/api/home-api';
import { fetchPopupNotices } from '@/features/notices/api/notice-api';
import { noticeQueryKeys } from '@/features/notices/queries/query-keys';

jest.mock('@/shared/observability/sentry', () => ({ reportApiFailure: jest.fn(), reportApiSuccess: jest.fn() }));
jest.mock('@/shared/i18n', () => ({ getCurrentLanguage: () => 'ko' }));

test.each([
  ['홈 요약', fetchHomeSummary],
  ['로그인 공지', fetchPopupNotices],
])('%s: 캐시를 비우면 진행 중 요청을 중단한다', async (_name, fetcher) => {
  let sent: RequestInit | undefined;
  globalThis.fetch = jest.fn((_url, init) => {
    sent = init;
    return new Promise<Response>(() => {});
  });
  const client = new QueryClient();
  void client.fetchQuery<unknown>({ queryKey: ['test'], queryFn: ({ signal }) => fetcher(signal) }).catch(() => undefined);
  await Promise.resolve();
  expect(sent?.signal?.aborted).toBe(false);
  client.clear();
  expect(sent?.signal?.aborted).toBe(true);
});

test('공지 키는 언어마다 다르다', () => {
  expect(noticeQueryKeys.popup('ko')).not.toEqual(noticeQueryKeys.popup('en'));
});
