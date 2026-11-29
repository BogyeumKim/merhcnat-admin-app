import { Redirect } from 'expo-router';

import { useTranslation } from '@/shared/i18n';
import { useBlockBackButton } from '@/shared/lib/use-block-back-button';
import { blockingFallbackHref, useBlockingPayload } from '@/shared/model/blocking-payload';
import { BlockingScreenLayout } from '@/shared/ui/blocking-screen-layout';
import { icons } from '@/shared/ui/icons';

import { useAccountNoticeActions } from '../hooks/use-account-notice-actions';

/** 정지된 계정(`ACCOUNT_SUSPENDED`). 잠김 화면과 같은 차단 화면 패턴: 재시도 없이 고객센터 연락 + [로그인 화면으로], 뒤로가기는 앱 종료.
 * 앱 내부 이동(`routeBlockingError`)으로 열린 경우에만 그린다(외부 링크로 열리면 돌려보냄). */
export default function AccountSuspendedScreen() {
  const { t } = useTranslation();
  const payload = useBlockingPayload('suspended');
  const { back } = useAccountNoticeActions();

  useBlockBackButton(true, 'exit');

  if (!payload) return <Redirect href={blockingFallbackHref()} />;

  return (
    <BlockingScreenLayout
      icon={icons.accountSuspended}
      tone="warning"
      title={t('suspended.title')}
      description={t('suspended.body')}
      showSupport
      primaryAction={{ testID: 'suspended-back', label: t('suspended.back'), onPress: back }}
    />
  );
}
