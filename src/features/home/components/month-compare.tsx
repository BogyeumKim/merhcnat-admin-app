import { View } from 'react-native';

import { spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { Reveal } from './reveal';

export type MonthCompareView = {
  /** 위에서부터 이번 달, 지난달 같은 날까지. `ratio`는 0–1, `null`은 값 없음·숨김(빈 줄). 이번 달 금액은 카드의 큰 숫자라 되풀이하지 않는다. */
  rows: readonly { key: 'current' | 'previous'; label: string; amount?: string; ratio: number | null }[];
  summary: string;
};

const BAR_HEIGHT = 8;

/** 이번 달과 지난달의 얇은 가로 막대 두 줄(카카오페이 월 비교). 이번 달만 색, 지난달은 중립. */
export function MonthCompare({ view, animate }: { view: MonthCompareView; animate: boolean }) {
  const colors = useNativeColors();

  return (
    <View testID="home-month-compare" accessible accessibilityLabel={view.summary} style={{ gap: spacing.sm + spacing.xs }}>
      {view.rows.map((row) => (
        <View key={row.key} style={{ gap: spacing.xs + spacing.xxs }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: spacing.sm }}>
            <AppText variant="fieldLabel" tone={row.key === 'current' ? 'default' : 'secondary'}>
              {row.label}
            </AppText>
            {row.amount ? (
              <AppText variant="fieldLabel" tone="secondary" tabular fit>
                {row.amount}
              </AppText>
            ) : null}
          </View>
          <View style={{ height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, backgroundColor: colors.tonal, overflow: 'hidden' }}>
            {row.ratio ? (
              <Reveal axis="x" animate={animate} style={{ width: `${row.ratio * 100}%`, height: BAR_HEIGHT }}>
                <View style={{ flex: 1, borderRadius: BAR_HEIGHT / 2, backgroundColor: row.key === 'current' ? colors.chart1 : colors.fieldBorder }} />
              </Reveal>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
