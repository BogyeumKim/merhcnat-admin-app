import { useState } from 'react';
import { View } from 'react-native';

import { radius, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { gridColumns } from '../model/charts';

export type SettlementWeekView = {
  title: string;
  /** 스크린 리더가 띠 대신 읽는 문장: 날짜마다 금액과 상태. */
  summary: string;
  days: readonly {
    date: string;
    /** 요일 한 글자, 오늘은 "오늘". */
    weekday: string;
    dayOfMonth: string;
    /** 줄인 금액("111만"), 숨김 "•••", 없음 "-". */
    amount: string;
    today: boolean;
    /** 다음 입금일(대표 금액의 날). */
    next: boolean;
  }[];
};

/** 칸 하나의 최소 폭(줄인 금액 글자 + 여백). 큰 글꼴에서는 배율만큼 넓어지고, 다섯 칸이 안 되면 하루가 한 줄인 목록이 된다. */
const MIN_CELL = 44;
const COLUMNS = [5] as const;

/** 월–금 입금 띠: 작은 달력 칸 다섯 개(요일 · 날짜 · 금액). 다음 입금일은 채운 칸, 오늘은 테두리(색만이 아니라 "오늘" 글자로도 알린다). */
export function SettlementWeek({ view }: { view: SettlementWeekView }) {
  const colors = useNativeColors();
  const { fontScale } = useWindowLayout();
  const [width, setWidth] = useState(0);
  const columns = width > 0 ? gridColumns(COLUMNS, width, MIN_CELL * fontScale) : COLUMNS[0];
  const list = columns === 1;

  return (
    <View testID="home-settlement-week" accessible accessibilityLabel={view.summary} style={{ gap: spacing.sm }}>
      <AppText variant="fieldLabel" tone="secondary">
        {view.title}
      </AppText>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ flexDirection: list ? 'column' : 'row', rowGap: spacing.xs, marginHorizontal: -spacing.xs / 2 }}>
        {view.days.map((day) => (
          // 폭은 비율로 준다(바로가기와 같음). `flex: 1`은 다른 화면에서 펼친 뒤 돌아오면 iOS에서 칸이 이전 폭으로 남아 카드 밖으로 나갔다(듀오).
          <View key={day.date} style={{ width: `${100 / columns}%`, paddingHorizontal: spacing.xs / 2 }}>
            <View
              style={{
                // 숫자만 있는 칸("-")은 Android에서 줄 높이가 낮아, 가장 높은 칸에 맞춰 늘린다.
                flexGrow: 1,
                flexDirection: list ? 'row' : 'column',
                flexWrap: list ? 'wrap' : 'nowrap',
                alignItems: 'center',
                columnGap: spacing.sm,
                rowGap: spacing.xxs,
                paddingVertical: spacing.sm,
                paddingHorizontal: list ? spacing.md : 0,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                borderWidth: 1.5,
                borderColor: day.today ? colors.categoryIndigo : 'transparent',
                backgroundColor: day.next ? colors.categoryIndigoSurface : colors.infoSurface,
              }}>
              <AppText variant="caption" tone={day.today ? 'default' : 'secondary'}>
                {day.weekday}
              </AppText>
              <AppText variant="headline" tabular style={list ? { flexGrow: 1 } : undefined}>
                {day.dayOfMonth}
              </AppText>
              <AppText variant="caption" tone={day.next ? 'default' : 'secondary'} tabular>
                {day.amount}
              </AppText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
