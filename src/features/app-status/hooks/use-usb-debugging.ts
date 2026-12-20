import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useBlockingPayload } from '@/shared/model/blocking-payload';
import { showErrorToast } from '@/shared/ui/toast';

import { isUsbDebuggingBlocked } from '../model/device-security';

/** `Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS`. */
const DEVELOPMENT_SETTINGS = 'android.settings.APPLICATION_DEVELOPMENT_SETTINGS';

/**
 * USB 디버깅 차단 화면의 동작: [개발자 옵션 열기], 앱으로 돌아왔을 때 디버깅이 꺼졌으면 화면을 닫고 이어서 쓴다
 * (필수 업데이트 화면의 복귀 확인과 같은 방식). 다시 켜면 `useStartupGate`의 포그라운드 검사가 이 화면을 다시 띄운다.
 */
export function useUsbDebugging() {
  const { t } = useTranslation();
  const payload = useBlockingPayload('usbDebugging');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || isUsbDebuggingBlocked()) return;
      navigateOnce(() => {
        if (router.canGoBack()) router.back();
        else router.replace('/sign-in');
      });
    });
    return () => subscription.remove();
  }, []);

  return {
    isInternal: payload !== null,
    openDeveloperOptions: async () => {
      try {
        await Linking.sendIntent(DEVELOPMENT_SETTINGS);
      } catch {
        showErrorToast({ id: 'usb-debugging:settings', title: t('usbDebugging.settingsUnavailable') });
      }
    },
  };
}
