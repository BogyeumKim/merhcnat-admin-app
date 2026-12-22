import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { ICON_BUTTON_TARGET } from '@/shared/ui/icon-button.types';
import { icons } from '@/shared/ui/icons';

import { AmountCard, type AmountView } from './amount-card';

/** ↻ 한 바퀴 시간. 새로고침 중에만 돈다(SOL "12월 소비 ↻", 당근페이 잔액 ↻). */
const SPIN = {
  animationName: { to: { transform: [{ rotate: '360deg' }] } },
  animationDuration: '800ms',
  animationIterationCount: 'infinite',
  animationTimingFunction: 'linear',
} as const;

type Props = {
  view: AmountView;
  /** 오른쪽 아래 상태 글자: "14:40 기준" 또는 "불러오지 못했어요". */
  status: string;
  refreshing: boolean;
  onRefresh: () => void;
  /** "내역" → 웹 거래 탭의 오늘 거래내역. */
  onOpen: () => void;
};

/**
 * 대표 카드 "오늘 매출": 큰 금액, "어제 이 시간보다 +N원", "결제 N건 · 취소 N건", 오른쪽 회색 "내역". 맨 아래 줄은 늘 보이는 "HH:mm 기준 ↻".
 * 불러오지 못하면 금액과 건수가 "-"이고 같은 자리 글자가 "불러오지 못했어요"로 바뀔 뿐 배치는 그대로다(오류 카드·별도 버튼 없음, 2026-12-06).
 */
export function SummaryHero({ view, status, refreshing, onRefresh, onOpen }: Props) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const reduceMotion = useReducedMotion();

  return (
    <AmountCard hero testID="home-hero" view={view} action={{ label: t('home.history'), onPress: onOpen, testID: 'home-sales-detail' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xxs }}>
        <AppText testID="home-status" variant="caption" tone="secondary" tabular style={{ flexShrink: 1 }}>
          {status}
        </AppText>
        <AppPressable
          testID="home-refresh"
          label={t('home.refresh')}
          onPress={onRefresh}
          style={{
            width: ICON_BUTTON_TARGET,
            height: ICON_BUTTON_TARGET,
            borderRadius: ICON_BUTTON_TARGET / 2,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Animated.View style={refreshing && !reduceMotion ? SPIN : null}>
            <AppIcon name={icons.refresh} size={18} color={colors.secondaryText} />
          </Animated.View>
        </AppPressable>
      </View>
    </AmountCard>
  );
}
