import { apiJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { dummyHomeSummary } from '../model/home-dummy';
import { homeSummarySchema, type HomeSummary } from '../model/schemas';

/**
 * 홈 더미 스위치(하나뿐): 개발 빌드는 더미 한 벌(`model/home-dummy.ts`), 릴리스 빌드는 서버. 요약(`fetchHomeSummary`)과
 * 서버 계약 전 카드(`useHomeScreen`의 미리보기)가 같은 기준을 쓴다. 릴리스에 가짜 금액이 나가지 않는다.
 */
export const HOME_DUMMY = __DEV__;

/** `GET /api/home/summary` (Bearer): 이 계정의 홈 화면 수치. 서버가 토큰으로 범위를 정한다. */
export async function fetchHomeSummary(signal?: AbortSignal): Promise<HomeSummary> {
  const fetchSummary = () => apiJson('/api/home/summary', homeSummarySchema, { signal });
  if (!HOME_DUMMY) return fetchSummary();
  // 단일·여러 가맹점 계정이 같은 더미를 받고, 어느 필드를 보일지는 화면이 범위(`homeScopeOf`)로 정한다.
  const dummy = dummyHomeSummary(Date.now());
  if (env.apiMock) return dummy;
  // 공지만 서버 값: 누르면 웹이 같은 id의 실제 공지를 연다.
  const { latestNotice, installmentNotice } = await fetchSummary();
  return { ...dummy, latestNotice, installmentNotice };
}
