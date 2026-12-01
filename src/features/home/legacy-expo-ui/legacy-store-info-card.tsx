import { Column, Row } from '@expo/ui';
import { Fragment } from 'react';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { Divider } from '@/shared/ui/divider';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';

import { CardTitle, HomeCard } from './legacy-home-card';
import type { HomeSummary } from '../model/schemas';

/** "내 가맹점": 제목 줄 + "자세히 >"(웹 가맹점 정보), 라벨/값 행(상태·사업자번호·정산 주기·정산 계좌·결제 서비스). 행 구분은 다른 목록 카드와 같은 `Divider`. */
export function StoreInfoCard({ store, onMore }: { store: NonNullable<HomeSummary['store']>; onMore: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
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
          <Divider color={colors.separator} />
          <InfoRow label={t('home.storeStatus')} value={t('home.storeNormal')} success />
        </>
      ) : null}
      {rows.map((row) => (
        <Fragment key={row.label}>
          <Divider color={colors.separator} />
          <InfoRow label={row.label} value={row.value} />
        </Fragment>
      ))}
    </HomeCard>
  );
}

/** 라벨 | 값 한 행. 손쉬운 사용 글꼴에서는 값을 라벨 아래로 내린다(나란히 두면 라벨이 한 글자씩 꺾였다, 접힌 Fold 2.0 실측). */
function InfoRow({ label, value, success = false }: { label: string; value: string; success?: boolean }) {
  const { isLargeText } = useWindowLayout();
  const Line = isLargeText ? Column : Row;

  return (
    <Line
      alignment={isLargeText ? 'start' : 'center'}
      spacing={isLargeText ? spacing.xxs : spacing.md}
      style={{ width: '100%', paddingVertical: spacing.sm + spacing.xs }}>
      <Column modifiers={isLargeText ? undefined : FILL_ROW}>
        <NativeText variant="subhead" tone="secondary">
          {label}
        </NativeText>
      </Column>
      <NativeText variant="label" tone={success ? 'success' : 'default'} selectable>
        {value}
      </NativeText>
    </Line>
  );
}
