import { Redirect } from 'expo-router';

import { useTranslation } from '@/shared/i18n';
import { useBlockBackButton } from '@/shared/lib/use-block-back-button';
import { blockingFallbackHref } from '@/shared/model/blocking-payload';
import { BlockingScreenLayout } from '@/shared/ui/blocking-screen-layout';
import { icons } from '@/shared/ui/icons';

import { useUsbDebugging } from '../hooks/use-usb-debugging';

/**
 * Android 릴리스 빌드에서 USB·무선 디버깅이 켜져 있으면 막는다(2026-12-20 결정, 국내 은행 앱과 같은 방식). 루팅이 아니므로
 * 보안 위험 기기 화면과 문구가 다르고, [개발자 옵션 열기]로 끄러 갈 수 있다. 끄고 돌아오면 화면이 닫힌다(`useUsbDebugging`).
 * Android 뒤로가기는 앱 종료. 앱 내부 이동(`showBlockingScreen`)으로 열린 경우에만 그린다.
 */
export default function UsbDebuggingScreen() {
  const { t } = useTranslation();
  const { isInternal, openDeveloperOptions } = useUsbDebugging();

  useBlockBackButton(true, 'exit');

  if (!isInternal) return <Redirect href={blockingFallbackHref()} />;

  return (
    <BlockingScreenLayout
      icon={icons.usbDebugging}
      tone="warning"
      title={t('usbDebugging.title')}
      description={t('usbDebugging.body')}
      primaryAction={{ testID: 'usb-debugging-settings', label: t('usbDebugging.action'), onPress: openDeveloperOptions }}
    />
  );
}
