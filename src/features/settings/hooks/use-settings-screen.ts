import { router } from 'expo-router';
import { Linking } from 'react-native';

import { setLanguage, SUPPORTED_LANGUAGES, useCurrentLanguage, useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useAmountsHidden, useSetAmountsHidden } from '@/shared/model/hide-amounts-store';

import { usePushPermission } from './use-push-permission';

/**
 * 설정 화면의 동작: 알림 권한 표시 문구, OS 설정 열기, 비밀번호 변경 이동, 언어 변경, 금액 숨기기(홈 맨 아래 링크와 같은 설정).
 * 화면(`settings-screen.tsx`)은 렌더링만 한다.
 */
export function useSettingsScreen() {
  const { t } = useTranslation();
  // 구독형: 언어를 바꾸면 피커 선택값도 다시 그려진다(`getCurrentLanguage()`는 렌더 시점 값만 읽는다).
  const language = useCurrentLanguage();
  const push = usePushPermission();
  const pushLabel = {
    checking: t('settings.pushUnknown'),
    granted: t('settings.pushOn'),
    denied: t('settings.pushOff'),
    unavailable: t('settings.pushUnavailable'),
  }[push];

  const amountsHidden = useAmountsHidden();
  const setAmountsHidden = useSetAmountsHidden();

  return {
    language,
    amountsHidden,
    setAmountsHidden,
    pushLabel,
    openSystemSettings: () => void Linking.openSettings(),
    openChangePassword: () => navigateOnce(() => router.push('/settings-password')),
    /** 선택 메뉴가 돌려준 값(문자열)을 지원 언어로 좁혀 바꾼다. */
    changeLanguage: (next: string) => {
      const language = SUPPORTED_LANGUAGES.find((supported) => supported === next);
      if (language) void setLanguage(language);
    },
  };
}
