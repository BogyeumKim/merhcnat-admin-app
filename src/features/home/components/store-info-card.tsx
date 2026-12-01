import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CardTitle, HomeCard, ROW_PADDING, RowDivider } from './home-card';
import type { HomeSummary } from '../model/schemas';

/** "내 가맹점": 제목 줄 + "자세히 >"(웹 가맹점 정보), 라벨/값 행(상태·사업자번호·정산 주기·정산 계좌·결제 서비스). */
export function StoreInfoCard({ store, onMore }: { store: NonNullable<HomeSummary['store']>; onMore: () => void }) {
  const { t } = useTranslation();
  const rows = [
    { label: t('home.bizNo'), value: store.bizNo },
    { label: t('home.settlementCycle'), value: store.settlementCycle },
    { label: t('home.settlementAccount'), value: store.settlementAccount },
    { label: t('home.services'), value: store.services },
  ];

  return (
    <HomeCard shape="list" gap={0}>
      <CardTitle title={t('home.myStore')} link={t('home.storeMore')} onLink={onMore} testID="home-store-more" />
      {store.normal ? (
        <>
          <RowDivider />
          <InfoRow label={t('home.storeStatus')} value={t('home.storeNormal')} success />
        </>
      ) : null}
      {rows.map((row) => (
        <Fragment key={row.label}>
          <RowDivider />
          <InfoRow label={row.label} value={row.value} />
        </Fragment>
      ))}
    </HomeCard>
  );
}

/** 라벨 | 값 한 행. 한 줄에 들어가지 않으면 값이 라벨 아래 줄로 내려간다(`flexWrap`). */
function InfoRow({ label, value, success = false }: { label: string; value: string; success?: boolean }) {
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
      <AppText variant="label" tone={success ? 'success' : 'default'} selectable>
        {value}
      </AppText>
    </View>
  );
}
