import { Column, Row, Spacer } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';

import { CardTitle, HomeCard } from './home-card';
import { formatAmount, formatWeekday, formatWeekdayLong } from '../model/format';
import type { HomeSummary } from '../model/schemas';
import { summarizeWeek } from '../model/week-chart';

const CHART_HEIGHT = 110;
const BAR_GAP = spacing.sm + spacing.xxs;
/** 막대 위 모서리만 둥글게 보이는 정도(시안 6/2). 범용 style은 모서리별 반경이 없어 한 값으로 둔다. */
const BAR_RADIUS = 6;
const MIN_BAR = 6;

/**
 * 최근 7일 막대(시안의 그래프 하나, 차트 라이브러리 없음): 오늘 막대만 action 색, 나머지는 옅은 회색.
 * 제목 줄 오른쪽에 하루 평균(오늘 제외), 아래에 한 줄 해석("토요일 매출이 가장 많았어요").
 * 막대·요일 칸은 폭을 계산하지 않고 칸마다 `FILL_ROW`로 카드 폭을 똑같이 나눈다(넓은 창·폼 시트에서도 맞음).
 * 색 칸은 래퍼 안에서 `width: '100%'`로 채운다(iOS는 배경이 유연 프레임보다 먼저 붙어 래퍼 자체에 줄 수 없다).
 */
export function WeekCard({ days }: { days: NonNullable<HomeSummary['weeklySales']> }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const hidden = useAmountsHidden();
  const { average, peak, max } = summarizeWeek(days);
  const todayIndex = days.length - 1;
  // 손쉬운 사용 글꼴에서는 칸이 좁아 "오늘"이 두 줄로 꺾인다: 그때는 오늘도 요일 한 글자로(굵게) 쓴다. 오늘은 막대 색으로도 구분된다.
  const { isLargeText } = useWindowLayout();

  return (
    <HomeCard gap={spacing.md}>
      <CardTitle
        title={t('home.weekTitle')}
        trailing={t('home.weekAverage', { amount: hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(average) }) })}
      />
      <Column spacing={spacing.sm} style={{ width: '100%' }}>
        <Row alignment="end" spacing={BAR_GAP} style={{ width: '100%', height: CHART_HEIGHT }}>
          {days.map((day, index) => (
            <Column key={day.date} modifiers={FILL_ROW}>
              <Column
                style={{
                  width: '100%',
                  height: Math.max(MIN_BAR, Math.round((day.amount / max) * CHART_HEIGHT)),
                  borderRadius: BAR_RADIUS,
                  backgroundColor: index === todayIndex ? colors.action : colors.separator,
                }}>
                {/* 자식 없는 Compose Column은 배경을 그리지 않는다(`.claude/rules/expo-ui.md`). */}
                <Spacer />
              </Column>
            </Column>
          ))}
        </Row>
        <Row spacing={BAR_GAP} style={{ width: '100%' }}>
          {days.map((day, index) => (
            <Column key={day.date} modifiers={FILL_ROW}>
              <Column alignment="center" style={{ width: '100%' }}>
                {index === todayIndex ? (
                  <NativeText variant="fieldLabel" center>
                    {isLargeText ? formatWeekday(day.date) : t('home.weekToday')}
                  </NativeText>
                ) : (
                  <NativeText variant="caption" tone="secondary" center>
                    {formatWeekday(day.date)}
                  </NativeText>
                )}
              </Column>
            </Column>
          ))}
        </Row>
      </Column>
      {peak ? (
        <NativeText variant="subhead" tone="secondary">
          {t('home.weekInsight', { day: formatWeekdayLong(peak.date) })}
        </NativeText>
      ) : null}
    </HomeCard>
  );
}
