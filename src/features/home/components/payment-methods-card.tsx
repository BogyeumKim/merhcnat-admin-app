import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

import { CardTitle, EmptyLine, HomeCard, ROW_PADDING, RowDivider } from './home-card';
import { formatAmount } from '../model/format';
import { withShares } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

/**
 * "오늘 결제수단별 매출"(Square Dashboard의 결제 수단 위젯): 수단마다 [이름 / 비율] [금액] 한 행.
 * 수단 이름은 서버가 정한 표시 이름 그대로, 비율은 앱이 계산한다(`withShares`). 금액 숨기기에서는 금액만 가린다.
 * 한 줄에 들어가지 않으면 금액이 이름 아래 줄로 내려간다(`flexWrap`).
 * 서버가 보내지 않았거나 빈 목록이면 카드는 그대로 두고 수단 행 자리에 "오늘 결제가 없어요" 한 줄(`EmptyLine`).
 */
export function PaymentMethodsCard({ methods }: { methods: HomeSummary['paymentMethodSales'] }) {
  const { t } = useTranslation();
  const hidden = useAmountsHidden();

  return (
    <HomeCard shape="list" gap={0}>
      <View style={{ paddingVertical: ROW_PADDING }}>
        <CardTitle title={t('home.methodsTitle')} />
      </View>
      {methods?.length ? null : (
        <>
          <RowDivider />
          <EmptyLine testID="home-methods-empty" icon={icons.emptyChart} text={t('home.methodsEmpty')} style={{ paddingVertical: ROW_PADDING }} />
        </>
      )}
      {withShares(methods ?? []).map((method) => (
        <Fragment key={method.name}>
          <RowDivider />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: spacing.md,
              rowGap: spacing.xxs,
              paddingVertical: ROW_PADDING,
            }}>
            <View style={{ flexGrow: 1, gap: spacing.xxs }}>
              <AppText variant="label">{method.name}</AppText>
              <AppText variant="caption" tone="secondary" tabular>
                {t('home.methodShare', { percent: method.percent })}
              </AppText>
            </View>
            <AppText variant="label" tabular>
              {hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(method.amount) })}
            </AppText>
          </View>
        </Fragment>
      ))}
    </HomeCard>
  );
}
