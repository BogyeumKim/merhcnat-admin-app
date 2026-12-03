import { apiJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { dummyHomeSummary } from '../model/home-dummy';
import { homeSummarySchema, type HomeSummary } from '../model/schemas';

/** `GET /api/home/summary` (Bearer): 이 계정의 홈 화면 수치. 서버가 토큰으로 범위를 정한다. */
export async function fetchHomeSummary(): Promise<HomeSummary> {
  // 개발 전용 대체 데이터(`EXPO_PUBLIC_API_MOCK=1`). 홈 더미 한 벌(`model/home-dummy.ts`)과 같은 값.
  // 단일·여러 가맹점 계정이 같은 값을 받고, 어느 필드를 보일지는 화면이 범위(`homeScopeOf`)로 정한다.
  if (__DEV__ && env.apiMock) return dummyHomeSummary(Date.now());
  return apiJson('/api/home/summary', homeSummarySchema);
}
