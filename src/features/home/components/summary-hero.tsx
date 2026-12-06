import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden, useSetAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { ICON_BUTTON_TARGET } from '@/shared/ui/icon-button.types';
import { icons } from '@/shared/ui/icons';

import { HomeCard, ROW_PADDING } from './home-card';
import { formatAmount, formatClock } from '../model/format';
import { compareSales } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

type Props = {
  summary: HomeSummary;
  /** 수치를 가져온 시각(ms). 새로고침 버튼과 함께 "14:40 기준"으로 표시한다. */
  updatedAt: number;
  /** 새로고침 진행 중: 기준 시각 대신 "새로고침 중"을 보여준다. */
  refreshing: boolean;
  onRefresh: () => void;
  /** 오늘 매출 → 웹 거래 탭의 오늘 거래내역. */
  onOpen: () => void;
};

/**
 * 대표 카드: "오늘 매출" 라벨, 큰 금액 하나, 어제 같은 시각과의 비교(서버가 보낸 경우), 승인·취소 건수와 기준 시각(눌러서 새로고침).
 * 라벨·금액을 누르면 오늘 거래내역이 열린다. 오른쪽 위 눈 아이콘은 모든 금액 숨기기/보기(홈 전체와 웹 탭이 같이 따른다).
 * 누르는 영역을 셋으로 나눈다: 카드 전체를 누르게 하면 스크린 리더가 안의 버튼까지 한 요소로 합친다.
 */
export function SummaryHero({ summary, updatedAt, refreshing, onRefresh, onOpen }: Props) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const hidden = useAmountsHidden();
  const setHidden = useSetAmountsHidden();
  const amount = t('home.amount', { amount: formatAmount(summary.todaySales) });
  const vsYesterday = compareSales(summary.todaySales, summary.yesterdaySalesToNow);
  const compareText = vsYesterday ? t(`home.todayCompare.${vsYesterday.direction}`, { percent: vsYesterday.percent }) : null;
  // 라벨·금액·비교 묶음은 버튼 하나로 읽힌다. 숨긴 금액은 점 대신 "금액 숨김"으로 읽는다.
  const openLabel = [t('home.todaySales'), hidden ? t('home.hiddenAmountA11y') : amount, compareText, t('home.openDetails')]
    .filter(Boolean)
    .join(', ');
  const hideLabel = hidden ? t('home.showAmounts') : t('home.hideAmounts');

  return (
    <HomeCard shape="hero" gap={spacing.sm}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
        {/* 금액은 누르는 영역 안이라 길게 눌러 복사(selectable)를 두지 않는다. */}
        <AppPressable
          testID="home-sales-detail"
          label={openLabel}
          onPress={onOpen}
          style={{ flex: 1, gap: spacing.sm, paddingVertical: spacing.xs }}>
          <AppText variant="label" tone="secondary">
            {t('home.todaySales')}
          </AppText>
          <AppText variant="display" tabular>
            {hidden ? t('home.hiddenAmount') : amount}
          </AppText>
          {compareText ? (
            <AppText variant="subhead" tone="secondary" tabular>
              {compareText}
            </AppText>
          ) : null}
        </AppPressable>
        <AppPressable
          testID="home-hide-amounts"
          label={hideLabel}
          onPress={() => setHidden(!hidden)}
          style={{
            width: ICON_BUTTON_TARGET,
            height: ICON_BUTTON_TARGET,
            borderRadius: ICON_BUTTON_TARGET / 2,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <AppIcon name={hidden ? icons.amountsShow : icons.amountsHide} size={18} color={colors.secondaryText} />
        </AppPressable>
      </View>
      {/* 건수 | 기준 시각 ⟳. 한 줄에 들어가지 않으면 기준 시각이 건수 아래 줄로 내려간다. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm }}>
        <AppText variant="subhead" tone="secondary" tabular style={{ flexGrow: 1 }}>
          {t('home.counts', { approvals: summary.approvalCount, cancellations: summary.cancellationCount })}
        </AppText>
        <AppPressable
          testID="home-refresh"
          label={t('home.refresh')}
          onPress={onRefresh}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: ROW_PADDING }}>
          <AppText variant="subhead" tone="secondary" tabular style={{ flexShrink: 1 }}>
            {refreshing ? t('home.refreshing') : t('home.asOf', { time: formatClock(updatedAt) })}
          </AppText>
          <AppIcon name={icons.refresh} size={14} color={colors.secondaryText} />
        </AppPressable>
      </View>
    </HomeCard>
  );
}
