import { apiJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { homeSummarySchema, unreadCountSchema, type HomeSummary } from '../model/schemas';

/** `GET /api/home/summary` (Bearer): 이 계정의 홈 화면 수치. 서버가 토큰으로 범위를 정한다. */
export async function fetchHomeSummary(signal?: AbortSignal): Promise<HomeSummary> {
  // 개발 전용 mock 모드. 릴리스 번들에서는 이 분기와 fixture 모듈이 제거된다.
  if (__DEV__ && env.apiMock) return (await import('./home-api.mock')).mockHomeSummary(Date.now());
  return apiJson('/api/home/summary', homeSummarySchema, { signal });
}

/** `GET /api/notifications/unread-count` (Bearer): 읽지 않은 알림 수. */
export async function fetchUnreadCount(signal?: AbortSignal): Promise<number> {
  if (__DEV__ && env.apiMock) return 3;
  return (await apiJson('/api/notifications/unread-count', unreadCountSchema, { signal })).unreadCount;
}
