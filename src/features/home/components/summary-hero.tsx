import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useTranslation } from '@/shared/i18n';
import { spacing, useInlineIconSize, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { ICON_BUTTON_TARGET } from '@/shared/ui/icon-button.types';
import { icons } from '@/shared/ui/icons';

import type { AmountView } from './amount-card';
import { AmountText } from './amount-text';
import { DeltaPill } from './delta-pill';
import { HeroSurface } from './hero-surface';
import { CardAction } from './home-card';
import { WeekChart, type WeekView } from './week-chart';

/** ↻ 한 바퀴 시간. 새로고침 중에만 돈다(SOL "12월 소비 ↻", 당근페이 잔액 ↻). */
const SPIN = {
  animationName: { to: { transform: [{ rotate: '360deg' }] } },
  animationDuration: '800ms',
  animationIterationCount: 'infinite',
  animationTimingFunction: 'linear',
} as const;

export type HeroView = AmountView & {
  /** "결제 38건 · 취소 2건". 금액이 아니라 금액 숨기기와 상관없다. */
  counts: { shown: string; spoken: string };
};

type Props = {
  view: HeroView;
  week: WeekView;
  /** "14:40 기준" 또는 "불러오지 못했어요". */
  status: string;
  refreshing: boolean;
  /** 차트가 처음 나타나는 움직임을 보인다. */
  animate: boolean;
  onRefresh: () => void;
  /** "내역" → 웹 거래 탭의 오늘 거래내역. */
  onOpen: () => void;
};

/**
 * 대표 카드 "오늘 매출": 큰 금액, 어제 이 시간 비교 알약, 결제·취소 건수, 최근 7일 막대. 제목 옆은 늘 보이는 "HH:mm 기준 ↻".
 * 불러오지 못하면 값이 "-", 막대가 비고 같은 자리 글자가 "불러오지 못했어요"로 바뀔 뿐 배치는 그대로다(오류 카드·별도 버튼 없음).
 */
export function SummaryHero({ view, week, status, refreshing, animate, onRefresh, onOpen }: Props) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const iconSize = useInlineIconSize(18);
  const reduceMotion = useReducedMotion();

  return (
    <HeroSurface testID="home-hero">
      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm }}>
          <AppText variant="label" tone="onAction">
            {view.label}
          </AppText>
          <View style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center' }}>
            <AppText testID="home-status" variant="caption" tone="onAction" tabular style={{ flexShrink: 1 }}>
              {status}
            </AppText>
            <AppPressable
              testID="home-refresh"
              label={t('home.refresh')}
              onPress={onRefresh}
              hitSlop={spacing.xxs}
              style={{
                width: ICON_BUTTON_TARGET,
                height: ICON_BUTTON_TARGET,
                borderRadius: ICON_BUTTON_TARGET / 2,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Animated.View style={refreshing && !reduceMotion ? SPIN : null}>
                <AppIcon name={icons.refresh} size={iconSize} color={colors.onAction} />
              </Animated.View>
            </AppPressable>
          </View>
          <CardAction label={t('home.history')} onPress={onOpen} testID="home-sales-detail" onHero />
        </View>
        <View
          testID="home-hero-amount"
          accessible
          accessibilityLabel={[view.label, view.spoken, view.delta?.spoken, view.counts.spoken].filter(Boolean).join(', ')}
          style={{ gap: spacing.sm }}>
          <AmountText amount={view} variant="display" tone="onAction" />
          {/* 건수는 늘 다음 줄: 금액을 숨기면 알약이 짧아져 같은 줄로 올라오며 카드 높이가 바뀌는 것을 막는다. */}
          {view.delta ? <DeltaPill delta={view.delta} onHero /> : null}
          <AppText variant="fieldLabel" tone="onAction" tabular>
            {view.counts.shown}
          </AppText>
        </View>
      </View>
      <WeekChart view={week} animate={animate} />
    </HeroSurface>
  );
}
