import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { env } from '@/shared/config/env';

import { apiJson } from './client';

/** 출시 스위치 중 앱이 쓰는 값. 나머지는 웹이 읽는다. */
const launchFeaturesSchema = z.object({ notifications: z.boolean() });

/** `GET /api/launch-features` (Bearer): 서버 설정으로 여닫는 기능. 앱을 다시 배포하지 않고 연다. */
export async function fetchLaunchFeatures(signal?: AbortSignal) {
  if (__DEV__ && env.apiMock) return { notifications: true };
  return apiJson('/api/launch-features', launchFeaturesSchema, { signal });
}

/** 알림(홈 종, 설정의 알림 줄)을 보일지. 받기 전이거나 실패하면 숨긴다. 로그인 동안 바뀌지 않는다(로그아웃하면 캐시가 비워진다). */
export function useNotificationsOpen(): boolean {
  const { data } = useQuery({ queryKey: ['launch-features'], queryFn: ({ signal }) => fetchLaunchFeatures(signal), staleTime: Infinity });
  return data?.notifications ?? false;
}
