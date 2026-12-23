import { View, type ColorValue } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

import { spacing } from '@/shared/theme';

import { Reveal } from './reveal';
import type { WeekBars } from '../model/charts';

/** 0선 쪽은 각지게, 값이 끝나는 쪽만 둥글게. */
const UP = { borderTopLeftRadius: spacing.xs, borderTopRightRadius: spacing.xs } as const;
const DOWN = { borderBottomLeftRadius: spacing.xs, borderBottomRightRadius: spacing.xs } as const;

type Props = {
  bars: WeekBars;
  colorOf: (index: number) => ColorValue;
  lineColor: ColorValue;
  width: number;
  height: number;
  barWidth: number;
  /** 막대 뒤의 빈 폭. */
  gapAfter: (index: number) => number;
  /** 첫 막대 앞의 빈 폭. */
  inset: number;
  /** 0선 양 끝을 들이는 폭. */
  lineInset?: number;
  animate: boolean;
};

/** 홈 막대그래프의 그림 부분(react-native-gifted-charts)과 0선. 글자·누르는 칸은 부르는 쪽이 맡고, 스크린 리더에서는 숨긴다. */
export function BarPlot({ bars, colorOf, lineColor, width, height, barWidth, gapAfter, inset, lineInset = 0, animate }: Props) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height, overflow: 'hidden' }}>
      {width > 0 ? (
        <Reveal axis="y" animate={animate} style={{ height }}>
          <BarChart
            stackData={bars.bars.map((bar, index) => ({
              spacing: gapAfter(index),
              stacks: [
                { value: bar?.base ?? 0, color: 'transparent' },
                { value: bar?.value ?? 0, color: colorOf(index), ...(bar && bar.base < bars.zeroAt ? DOWN : UP) },
              ],
            }))}
            height={height}
            maxValue={bars.maxValue}
            noOfSections={1}
            barWidth={barWidth}
            initialSpacing={inset}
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
      {/* 0선: 취소가 더 많은 칸이 있을 때만 바닥에서 올라온다. */}
      <View
        style={{ position: 'absolute', left: lineInset, right: lineInset, bottom: (bars.zeroAt / bars.maxValue) * height, height: 1, backgroundColor: lineColor }}
      />
    </View>
  );
}
