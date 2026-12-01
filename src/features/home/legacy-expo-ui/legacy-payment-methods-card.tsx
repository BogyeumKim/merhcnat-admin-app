import { Column, Row } from '@expo/ui';
import { Fragment } from 'react';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { Divider } from '@/shared/ui/divider';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';

import { CardTitle, HomeCard } from './legacy-home-card';
import { formatAmount } from '../model/format';
import { withShares } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

/**
 * "오늘 결제수단별 매출"(Square Dashboard의 결제 수단 위젯과 같은 역할): 수단마다 [이름 / 비율] [금액] 한 행.
 * 수단 이름은 서버가 정한 표시 이름 그대로, 비율은 합계로 앱이 계산한다(`withShares`). 금액 숨기기에서는 금액만 가리고 비율은 둔다.
 * 손쉬운 사용 글꼴에서는 금액을 이름 아래로 내린다(`InfoRow`와 같은 규칙).
 */
export function PaymentMethodsCard({ methods }: { methods: NonNullable<HomeSummary['paymentMethodSales']> }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const hidden = useAmountsHidden();
  const { isLargeText } = useWindowLayout();
  const Line = isLargeText ? Column : Row;

  return (
    <HomeCard shape="list" gap={0}>
      <Column style={{ width: '100%', paddingVertical: spacing.sm + spacing.xs }}>
        <CardTitle title={t('home.methodsTitle')} />
      </Column>
      {withShares(methods).map((method) => (
        <Fragment key={method.name}>
          <Divider color={colors.separator} />
          <Line
            alignment={isLargeText ? 'start' : 'center'}
            spacing={isLargeText ? spacing.xxs : spacing.md}
            style={{ width: '100%', paddingVertical: spacing.sm + spacing.xs }}>
            <Column spacing={spacing.xxs} modifiers={isLargeText ? undefined : FILL_ROW}>
              <NativeText variant="label">{method.name}</NativeText>
              <NativeText variant="caption" tone="secondary" tabular>
                {t('home.methodShare', { percent: method.percent })}
              </NativeText>
            </Column>
            <NativeText variant="label" tabular>
              {hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(method.amount) })}
            </NativeText>
          </Line>
        </Fragment>
      ))}
    </HomeCard>
  );
}
