import { useState } from 'react';
import { View } from 'react-native';

import { spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';
import type { ColorIconName } from '@/shared/ui/color-icons';
import { IconBadge } from '@/shared/ui/icon-badge';

import { AmountText, type Amount } from './amount-text';
import { BarPlot } from './bar-plot';
import { HomeCard, RowDivider } from './home-card';
import { HOUR_SLOTS, type WeekBars } from '../model/charts';

export type HourlySalesView = {
  title: string;
  /** 그림이 말하는 한 문장("낮 12~3시에 가장 많이 팔렸어요"). 값이 없어도 같은 자리에 안내가 온다. */
  headline: string;
  /** 스크린 리더가 그림 대신 읽는 문장. */
  summary: string;
  /** 칸마다 어제, 오늘 순서의 막대. */
  bars: WeekBars;
  legend: { yesterday: string; today: string };
  /** 가로축 시각(두 칸마다 하나). */
  ticks: readonly string[];
  stats: readonly { key: string; icon: ColorIconName; label: string; amount: Amount }[];
};

const PLOT = 96;
/** 한 칸에서 막대 하나가 차지하는 비율과 최대 폭(펼친 창에서도 얇게). */
const BAR_RATIO = 0.32;
const BAR_MAX = 16;
const SWATCH = 10;

/**
 * 오늘 시간대별 매출(토스 소비 분석: 한 문장 → 그림 → 항목별 금액). 하루를 3시간씩 여덟 칸으로 나눠 어제(회색)와 오늘(파랑)을 나란히 둔다.
 * 24칸은 좁은 폭에서 막대가 3pt 아래로 얇아져 읽을 수 없다.
 */
export function HourlySalesCard({ view, animate }: { view: HourlySalesView; animate: boolean }) {
  const colors = useNativeColors();
  const [width, setWidth] = useState(0);
  const cell = width / HOUR_SLOTS.length;
  const barWidth = Math.min(BAR_MAX, cell * BAR_RATIO);
  const between = cell - barWidth * 2 - spacing.xxs;
  const barColors = { yesterday: colors.fieldBorder, today: view.bars.neutral ? colors.fieldBorder : colors.chart1 };

  return (
    <HomeCard gap={spacing.md} testID="home-hours">
      <View accessible accessibilityLabel={`${view.title}, ${view.summary}`} style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="subhead" tone="secondary">
            {view.title}
          </AppText>
          <AppText variant="headline">{view.headline}</AppText>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md }}>
          {(['yesterday', 'today'] as const).map((day) => (
            <View key={day} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs + spacing.xxs }}>
              <View style={{ width: SWATCH, height: SWATCH, borderRadius: 3, backgroundColor: barColors[day] }} />
              <AppText variant="caption" tone="secondary">
                {view.legend[day]}
              </AppText>
            </View>
          ))}
        </View>
        <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          <BarPlot
            bars={view.bars}
            colorOf={(index) => (index % 2 === 0 ? barColors.yesterday : barColors.today)}
            lineColor={colors.separator}
            width={width}
            height={PLOT}
            barWidth={barWidth}
            gapAfter={(index) => (index % 2 === 0 ? spacing.xxs : between)}
            inset={between / 2}
            animate={animate}
          />
          <View style={{ flexDirection: 'row', paddingTop: PLOT + spacing.xs }}>
            {view.ticks.map((tick) => (
              <AppText key={tick} variant="caption" tone="secondary" tabular style={{ flex: 1 }}>
                {tick}
              </AppText>
            ))}
          </View>
        </View>
      </View>
      <RowDivider />
      <View style={{ gap: spacing.md }}>
        {view.stats.map((stat) => (
          <View
            key={stat.key}
            testID={`home-hours-${stat.key}`}
            accessible
            accessibilityLabel={`${stat.label}, ${stat.amount.spoken}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs }}>
            <IconBadge icon={stat.icon} />
            {/* 글자가 크면 금액이 이름 아래 줄로 내려간다. */}
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm }}>
              <AppText variant="subhead" style={{ flexGrow: 1 }}>
                {stat.label}
              </AppText>
              <AmountText amount={stat.amount} variant="label" alignEnd />
            </View>
          </View>
        ))}
      </View>
    </HomeCard>
  );
}
