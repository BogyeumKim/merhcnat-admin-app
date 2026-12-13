import { useQuery } from '@tanstack/react-query';
import { getPermissionsAsync } from 'expo-notifications';

import { settingsQueryKeys } from './query-keys';

/** `checking`은 첫 읽기 전. */
export type PushPermission = 'checking' | 'granted' | 'denied';

async function readPushPermission(): Promise<Exclude<PushPermission, 'checking'>> {
  return (await getPermissionsAsync()).granted ? 'granted' : 'denied';
}

/**
 * OS 알림 권한. 시스템 설정에서 바뀔 수 있어 항상 오래된 값으로 둔다(`staleTime: 0`):
 * 앱이 포그라운드로 돌아오면 `focusManager`(AppState)가 다시 읽는다.
 */
export function usePushPermissionData(): PushPermission {
  const { data } = useQuery({ queryKey: settingsQueryKeys.pushPermission(), queryFn: readPushPermission, staleTime: 0 });
  return data ?? 'checking';
}
