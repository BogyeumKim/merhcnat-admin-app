import { AndroidImportance, deleteNotificationChannelAsync, setNotificationChannelAsync } from 'expo-notifications';
import { useEffect } from 'react';

import { translate, useCurrentLanguage } from '@/shared/i18n';

/**
 * Android 알림 채널. id는 서버 푸시의 `channelId`이자 서버 알림함 분류와 같다(2026-12-20 서버 계약, `docs/architecture/device-binding.md`).
 * 보안(새 기기 로그인, 잠김)만 HIGH(헤드업), 나머지는 DEFAULT. 만든 뒤에는 이름·설명만 바뀐다(중요도는 사용자 몫).
 */
const CHANNELS = [
  { id: 'payment', importance: AndroidImportance.DEFAULT },
  { id: 'settlement', importance: AndroidImportance.DEFAULT },
  { id: 'notice', importance: AndroidImportance.DEFAULT },
  { id: 'security', importance: AndroidImportance.HIGH },
] as const;

/**
 * 채널을 만들거나 현재 언어로 이름을 고친다(Android만, 같은 호출을 반복해도 된다). 이전 빌드의 단일 채널 `default`는 지운다.
 * Android 13+는 채널이 있어야 알림 권한 프롬프트를 띄우므로 권한 요청 전에도 부른다(`device-push.ts`).
 */
export async function setUpNotificationChannels(): Promise<void> {
  if (process.env.EXPO_OS !== 'android') return;
  await Promise.all([
    ...CHANNELS.map(({ id, importance }) => setNotificationChannelAsync(id, { name: translate(`notificationChannels.${id}`), importance })),
    deleteNotificationChannelAsync('default'),
  ]);
}

/** 시작할 때와 앱 언어를 바꿀 때마다 채널 이름을 맞춘다(OS 설정에 보이는 이름). 실패해도 앱 사용에는 영향이 없다. */
export function useNotificationChannels(): void {
  const language = useCurrentLanguage();
  useEffect(() => {
    setUpNotificationChannels().catch(() => undefined);
  }, [language]);
}
