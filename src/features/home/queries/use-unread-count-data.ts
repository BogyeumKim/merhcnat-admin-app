import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { homeQueryKeys } from './query-keys';
import { fetchUnreadCount } from '../api/home-api';

/**
 * 읽지 않은 알림 수. 알림함(웹 탭)에서 읽고 홈으로 돌아오면 다시 받는다: 보이는 동안만 구독하고 늘 오래된 값으로 둔다
 * (TanStack Query React Native 문서의 `subscribed: isFocused`). 실패하면 점만 보이지 않는다.
 */
export function useUnreadCountData({ enabled }: { enabled: boolean }) {
  const subscribed = useIsFocused();
  return useQuery({
    queryKey: homeQueryKeys.unreadCount(),
    queryFn: ({ signal }) => fetchUnreadCount(signal),
    staleTime: 0,
    enabled,
    subscribed,
  });
}
