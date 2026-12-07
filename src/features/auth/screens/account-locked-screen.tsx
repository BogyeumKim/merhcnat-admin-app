import { Redirect } from 'expo-router';

import { useTranslation } from '@/shared/i18n';
import { blockingFallbackHref, useBlockingPayload } from '@/shared/model/blocking-payload';
import { BlockingScreenLayout } from '@/shared/ui/blocking-screen-layout';
import { icons } from '@/shared/ui/icons';
import { InfoRows } from '@/shared/ui/info-rows';

import { useAccountNoticeActions } from '../hooks/use-account-notice-actions';
import { formatLockedAt } from '../model/locked';

/**
 * 계정 잠김(`ACCOUNT_LOCKED`, 디자인 1-11). 횟수는 쓰지 않는다. 가린 아이디(`mer*****01`)와 잠긴 시각은 서버가 준 경우에만 행을 보인다
 * (아이디는 서버 마스킹 값만 쓰며 앱이 입력값으로 만들지 않는다). 풀 수 있는 곳은 행으로 두지 않는다: 본문과 고객센터 버튼이 이미 말한다(2026-12-06). 재시도는 없고 고객센터 연락 + [로그인 화면으로].
 * 전체 화면이며 뒤로가기(Android)·뒤로 스와이프(iOS, 아래에 로그인 화면이 있을 때)는 로그인 화면으로 돌아간다(`useAccountNoticeActions`).
 * 표시 값은 URL이 아니라 `routeBlockingError`가 남긴 메모리 값이며, 없으면(외부 링크) 그리지 않는다.
 */
export default function AccountLockedScreen() {
  const { t } = useTranslation();
  const payload = useBlockingPayload('locked');
  const { back } = useAccountNoticeActions();

  if (!payload) return <Redirect href={blockingFallbackHref()} />;

  const lockedTime = formatLockedAt(payload.lockedAt, t('locked.today'));
  const rows = [
    ...(payload.userIdMasked ? [{ label: t('locked.userIdLabel'), value: payload.userIdMasked }] : []),
    ...(lockedTime ? [{ label: t('locked.lockedAtLabel'), value: lockedTime }] : []),
  ];

  return (
    <BlockingScreenLayout
      icon={icons.lock}
      tone="warning"
      title={t('locked.title')}
      description={t('locked.body')}
      details={<InfoRows rows={rows} />}
      showSupport
      primaryAction={{ testID: 'locked-back', label: t('locked.back'), onPress: back, variant: 'text' }}
    />
  );
}
