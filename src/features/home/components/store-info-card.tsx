import { Fragment, type PropsWithChildren } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

import { CardTitle, HomeCard, ROW_PADDING, RowDivider } from './home-card';
import type { HomeSummary } from '../model/schemas';

/**
 * "내 가맹점": 제목 줄 + "자세히 >"(웹 가맹점 정보), 라벨/값 행(상태(늘 보임)·사업자번호·정산 주기·정산 계좌·결제 서비스).
 * 서버가 가맹점 정보를 보내지 않으면 같은 행을 두고 값만 "-"로 비운다(토스페이먼츠·PG 관리자 화면의 빈 필드 관례).
 * 카드 높이가 계정과 상관없이 같아 넓은 창 두 칸의 길이도 흔들리지 않는다. "자세히"는 그대로 웹 가맹점 정보를 연다.
 */
export function StoreInfoCard({ store, onMore }: { store: HomeSummary['store']; onMore: () => void }) {
  const { t } = useTranslation();
  const rows = [
    { label: t('home.bizNo'), value: store?.bizNo },
    { label: t('home.settlementCycle'), value: store?.settlementCycle },
    { label: t('home.settlementAccount'), value: store?.settlementAccount },
    { label: t('home.services'), value: store?.services },
  ];

  return (
    <HomeCard shape="list" gap={0}>
      <CardTitle title={t('home.myStore')} link={t('home.storeMore')} onLink={onMore} testID="home-store-more" />
      <RowDivider />
      <StatusRow store={store} />
      {rows.map((row) => (
        <Fragment key={row.label}>
          <RowDivider />
          <InfoRow label={row.label} value={row.value} />
        </Fragment>
      ))}
    </HomeCard>
  );
}

/**
 * 상태 행: 늘 같은 자리에 둔다. 정상은 "정상"(성공색), 정상이 아니면 본문색 "확인 필요" 옆에 주의 아이콘(warning).
 * 뜻은 색이 아니라 문구가 전한다. "확인 필요"는 더미 문구다(서버 상태 값별 표시 문구는 도메인 확인, `docs/pending-decisions.md`).
 */
function StatusRow({ store }: { store: HomeSummary['store'] }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  if (store?.normal !== false) return <InfoRow label={t('home.storeStatus')} value={store ? t('home.storeNormal') : undefined} success />;

  return (
    <InfoRow label={t('home.storeStatus')} value={t('home.storeCheckNeeded')}>
      <AppIcon name={icons.caution} size={18} color={colors.warning} />
    </InfoRow>
  );
}

/** 값이 없는 칸의 표시. 스크린 리더는 "-" 대신 "정보 없음"을 읽는다. */
const NO_VALUE = '-';

/** 라벨 | 값 한 행. 한 줄에 들어가지 않으면 값이 라벨 아래 줄로 내려간다(`flexWrap`). 값이 없으면 "-"(보조색). */
function InfoRow({
  label,
  value,
  success = false,
  children,
}: PropsWithChildren<{ label: string; value: string | undefined; success?: boolean }>) {
  const { t } = useTranslation();

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: spacing.md,
        rowGap: spacing.xxs,
        paddingVertical: ROW_PADDING,
      }}>
      <AppText variant="subhead" tone="secondary" style={{ flexGrow: 1 }}>
        {label}
      </AppText>
      {value === undefined ? (
        <AppText variant="label" tone="secondary" accessibilityLabel={t('home.noValue')}>
          {NO_VALUE}
        </AppText>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          {children}
          <AppText variant="label" tone={success ? 'success' : 'default'} selectable>
            {value}
          </AppText>
        </View>
      )}
    </View>
  );
}
