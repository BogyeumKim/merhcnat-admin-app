import { Column, Row } from '@expo/ui';
import { Fragment } from 'react';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { Divider } from '@/shared/ui/divider';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { CardTitle, HomeCard } from './home-card';
import { formatAmount } from '../model/format';
import type { HomeSummary } from '../model/schemas';

/** 홈에는 최근 몇 건만 둔다(서버 계약에 개수 제한이 없어 앱이 자른다). 전체는 "거래에서 보기 >"에서 본다. */
const RECENT_LIMIT = 3;

/**
 * 짧은 목록(시안의 목록 하나): 제목 줄 + "거래에서 보기 >", 행마다 [카드명 / 시간 · 할부(· 취소)] [금액].
 * 여러 가맹점 계정(`showMerchant`)은 행 제목 앞에 가맹점 이름을 붙인다(서버가 보낸 경우). 취소 거래 금액은 회색이고
 * 보조 줄의 "취소" 글자로 알린다. 행을 누르면 그 거래 상세(웹 거래 탭).
 */
export function RecentCard({
  items,
  showMerchant,
  onMore,
  onItem,
}: {
  items: NonNullable<HomeSummary['recentTransactions']>;
  showMerchant: boolean;
  onMore: () => void;
  onItem: (id: string) => void;
}) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const hidden = useAmountsHidden();
  // 손쉬운 사용 글꼴에서는 금액을 제목·보조 줄 아래로 내린다(나란히 두면 가맹점·카드 이름이 한두 글자씩 꺾였다).
  const { isLargeText } = useWindowLayout();
  const Line = isLargeText ? Column : Row;

  return (
    <HomeCard shape="list" gap={0}>
      <CardTitle title={t('home.recentTitle')} link={t('home.recentMore')} onLink={onMore} testID="home-recent-more" />
      {items.slice(0, RECENT_LIMIT).map((item) => {
        const title = showMerchant && item.merchantName ? t('home.recentMerchant', { merchant: item.merchantName, card: item.cardName }) : item.cardName;
        const meta = item.canceled
          ? t('home.transactionMetaCanceled', { time: item.time, installment: item.installment })
          : t('home.transactionMeta', { time: item.time, installment: item.installment });
        const amount = t('home.amount', { amount: formatAmount(item.amount) });
        return (
        <Fragment key={item.id}>
          <Divider color={colors.separator} />
          <Line
            testID="home-recent-item"
            alignment={isLargeText ? 'start' : 'center'}
            spacing={isLargeText ? spacing.xxs : spacing.sm + spacing.xs}
            onPress={() => onItem(item.id)}
            modifiers={pressableA11y(`${title}, ${meta}, ${hidden ? t('home.hiddenAmountA11y') : amount}`)}
            style={{ width: '100%', paddingVertical: spacing.sm + spacing.xs }}>
            <Column spacing={spacing.xxs} modifiers={isLargeText ? undefined : FILL_ROW}>
              <NativeText variant="label">{title}</NativeText>
              <NativeText variant="caption" tone="secondary">
                {meta}
              </NativeText>
            </Column>
            <NativeText variant="label" tone={item.canceled ? 'secondary' : 'default'} tabular>
              {hidden ? t('home.hiddenAmount') : amount}
            </NativeText>
          </Line>
        </Fragment>
        );
      })}
    </HomeCard>
  );
}
