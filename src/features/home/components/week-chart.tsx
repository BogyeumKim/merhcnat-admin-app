import { useState } from 'react';
import { View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';

import { AmountText, type Amount } from './amount-text';
import { CARD_INSET } from './home-card';
import { Reveal } from './reveal';
import type { WeekBars } from '../model/charts';

export type WeekView = {
  bars: WeekBars;
  /** 스크린 리더가 그림 대신 읽는 요약 문장. */
  summary: string;
  /** 막대 위 한 줄: 평소에는 "최근 7일"과 합계, 날을 고르면 그 날짜와 금액. */
  caption: string;
  amount: Amount;
  /** 7일 칸(오래된 순, 마지막이 오늘). `label`은 스크린 리더용 "날짜, 금액". */
  days: readonly { date: string; weekday: string; label: string }[];
  selected: string | null;
  /** 날짜를 누른다. 값이 없으면(실패·미수신) 누를 수 없다. */
  onSelect?: (date: string) => void;
};

/** 막대 영역 높이. 넓은 창에서는 폭만 넓어진다. */
const PLOT = 72;
/** 칸 폭에서 막대가 차지하는 비율과 최대 폭(펼친 창에서도 얇게). */
const BAR_RATIO = 0.46;
const BAR_MAX = 28;
/** 0선 쪽은 각지게, 값이 끝나는 쪽만 둥글게. */
const UP = { borderTopLeftRadius: spacing.xs, borderTopRightRadius: spacing.xs } as const;
const DOWN = { borderBottomLeftRadius: spacing.xs, borderBottomRightRadius: spacing.xs } as const;

/**
 * 대표 카드의 최근 7일 막대(react-native-gifted-charts). 폭은 잰 칸 폭에서 정하고, 요일 글자와 누르는 영역은 같은 폭의 칸 7개가 맡는다:
 * 라이브러리 요일 글자는 높이가 고정이라 큰 글꼴에서 잘리고, 누르는 영역도 막대 높이뿐이라 0원인 날을 누를 수 없다.
 * 강조는 하나: 고른 날이 있으면 그날, 없으면 오늘.
 */
export function WeekChart({ view, animate }: { view: WeekView; animate: boolean }) {
  const colors = useNativeColors();
  const [width, setWidth] = useState(0);
  const cell = width / view.days.length;
  const barWidth = Math.min(BAR_MAX, cell * BAR_RATIO);
  const last = view.days.length - 1;
  const highlighted = view.bars.neutral ? null : (view.selected ?? view.days[last]?.date);

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        testID="home-week-summary"
        accessible
        accessibilityLabel={view.summary}
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.sm }}>
        <AppText variant="fieldLabel" tone="onAction">
          {view.caption}
        </AppText>
        <AmountText amount={view.amount} variant="fieldLabel" tone="onAction" alignEnd />
      </View>
      {/* 칸 폭을 44 이상으로 넓히려고 카드 안쪽 여백 일부를 쓴다. 첫 막대의 왼쪽 끝은 글자 세로줄과 맞는다. */}
      <View style={{ marginHorizontal: spacing.sm - CARD_INSET }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: PLOT, overflow: 'hidden' }}>
          {width > 0 ? (
            <Reveal axis="y" animate={animate} style={{ height: PLOT }}>
              <BarChart
                stackData={view.bars.bars.map((bar, index) => ({
                  stacks: [
                    { value: bar?.base ?? 0, color: 'transparent' },
                    { value: bar?.value ?? 0, color: view.days[index]?.date === highlighted ? colors.onAction : colors.heroBar, ...(bar && bar.base < view.bars.zeroAt ? DOWN : UP) },
                  ],
                }))}
                height={PLOT}
                maxValue={view.bars.maxValue}
                noOfSections={1}
                barWidth={barWidth}
                spacing={cell - barWidth}
                initialSpacing={(cell - barWidth) / 2}
                endSpacing={0}
                parentWidth={width}
                width={width}
                // 기본값은 위에 높이의 1/20을 더해 막대가 0선보다 내려가고 바닥이 잘린다.
                yAxisExtraHeight={0}
                xAxisThickness={0}
                yAxisLabelWidth={0}
                hideYAxisText
                hideAxesAndRules
                disableScroll
                disablePress
              />
            </Reveal>
          ) : null}
          {/* 0선: 취소가 더 많은 날이 있을 때만 바닥에서 올라온다. */}
          <View
            style={{
              position: 'absolute',
              left: spacing.sm + spacing.xs,
              right: spacing.sm + spacing.xs,
              bottom: (view.bars.zeroAt / view.bars.maxValue) * PLOT,
              height: 1,
              backgroundColor: colors.heroBar,
            }}
          />
        </View>
        <View style={{ flexDirection: 'row' }}>
          {view.days.map((day, index) => {
            const { onSelect } = view;
            const label = (
              <AppText variant={index === last ? 'fieldLabel' : 'caption'} tone="onAction" center>
                {day.weekday}
              </AppText>
            );
            const style = { flex: 1, paddingTop: PLOT + spacing.xs, paddingBottom: spacing.xs, borderRadius: radius.sm, overflow: 'hidden' } as const;
            return onSelect ? (
              <AppPressable
                key={day.date}
                testID={`home-week-${index}`}
                label={day.label}
                selected={day.date === view.selected}
                onPress={() => onSelect(day.date)}
                style={style}>
                {label}
              </AppPressable>
            ) : (
              <View key={day.date} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={style}>
                {label}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}
