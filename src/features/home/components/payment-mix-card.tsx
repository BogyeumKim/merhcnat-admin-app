import { View } from 'react-native';

import { spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { HomeCard } from './home-card';
import { Reveal } from './reveal';
import type { MixKey } from '../model/dashboard-preview';

export type PaymentMixView = {
  title: string;
  summary: string;
  /** 값이 없을 때 막대 아래 한 줄(자리는 늘 같다). */
  hint?: string;
  rows: readonly { key: MixKey; label: string; amount: string; percent: string; share: number }[];
};

/** 수단마다 고정 색: 금액 순서가 바뀌어도 같은 수단은 같은 색이다. */
const MIX_COLORS = { credit: 'chart1', debit: 'chart2', easyPay: 'chart3', transfer: 'chart4', other: 'fieldBorder' } as const satisfies Record<
  MixKey,
  keyof ReturnType<typeof useNativeColors>
>;
const BAR_HEIGHT = 14;
const SWATCH = 10;

/** 오늘 결제 수단 비율(토스 "카테고리별 소비"): 나눈 막대 하나 + 색·이름·비율·금액 목록. 값이 없으면 같은 배치에 중립 막대와 "-". */
export function PaymentMixCard({ view, animate }: { view: PaymentMixView; animate: boolean }) {
  const colors = useNativeColors();
  const segments = view.rows.filter((row) => row.share > 0);

  return (
    <HomeCard gap={spacing.md} testID="home-mix">
      <AppText variant="headline" accessibilityRole="header">
        {view.title}
      </AppText>
      <View accessible accessibilityLabel={view.summary} style={{ gap: spacing.md }}>
        <View style={{ height: BAR_HEIGHT, borderRadius: spacing.xs, overflow: 'hidden', backgroundColor: segments.length > 0 ? undefined : colors.tonal }}>
          <Reveal axis="x" animate={animate} style={{ flex: 1, flexDirection: 'row', gap: spacing.xxs }}>
            {segments.map((row) => (
              <View key={row.key} style={{ flex: row.share, minWidth: spacing.xs, borderRadius: spacing.xs, backgroundColor: colors[MIX_COLORS[row.key]] }} />
            ))}
          </Reveal>
        </View>
        {view.hint ? (
          <AppText variant="subhead" tone="secondary">
            {view.hint}
          </AppText>
        ) : null}
        <View style={{ gap: spacing.sm + spacing.xs }}>
          {view.rows.map((row) => (
            <View key={row.key} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm }}>
              <View style={{ width: SWATCH, height: SWATCH, borderRadius: 3, backgroundColor: colors[MIX_COLORS[row.key]] }} />
              <AppText variant="subhead">{row.label}</AppText>
              <AppText variant="subhead" tone="secondary" tabular style={{ flexGrow: 1 }}>
                {row.percent}
              </AppText>
              <AppText variant="label" tabular>
                {row.amount}
              </AppText>
            </View>
          ))}
        </View>
      </View>
    </HomeCard>
  );
}
