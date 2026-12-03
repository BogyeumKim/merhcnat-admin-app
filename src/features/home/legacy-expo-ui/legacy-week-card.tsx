import { Column, Row, Spacer } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';

import { CardTitle, HomeCard } from './legacy-home-card';
import { formatAmount, formatClock, formatWeekday, formatWeekdayLong } from '../model/format';
import { summarizeWeek } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

const CHART_HEIGHT = 110;
const BAR_GAP = spacing.sm + spacing.xxs;
/** 막대 위 모서리만 둥글게 보이는 정도(시안 6/2). 범용 style은 모서리별 반경이 없어 한 값으로 둔다. */
const BAR_RADIUS = 6;
const MIN_BAR = 6;
/**
 * 오늘 막대(진행 중)는 action 색을 옅게 칠해 끝난 날과 구분한다(Stripe·Shopify 차트의 진행 중 구간 관례).
 * 다른 날보다 낮아 보여도 하루가 끝난 값으로 읽히지 않게 아래 캡션("HH:mm 기준 · 진행 중")으로도 알린다.
 */
const IN_PROGRESS_OPACITY = 0.45;

type Props = {
  /** 최근 7일, 오래된 순. 마지막 항목이 오늘. */
  days: NonNullable<HomeSummary['weeklySales']>;
  /** 수치를 가져온 시각(ms): 오늘 막대가 언제까지의 값인지 캡션으로 알린다. */
  asOf: number;
};

/**
 * 최근 7일 막대(시안의 그래프 하나, 차트 라이브러리 없음): 오늘 막대만 옅은 action 색(진행 중), 나머지는 옅은 회색.
 * 제목 줄 오른쪽에 하루 평균(오늘 제외), 아래에 한 줄 해석("토요일 매출이 가장 많았어요")과 오늘이 진행 중이라는 캡션(기준 시각).
 * 막대·요일 칸은 폭을 계산하지 않고 칸마다 `FILL_ROW`로 카드 폭을 똑같이 나눈다(넓은 창·폼 시트에서도 맞음).
 * 색 칸은 래퍼 안에서 `width: '100%'`로 채운다(iOS는 배경이 유연 프레임보다 먼저 붙어 래퍼 자체에 줄 수 없다).
 */
export function WeekCard({ days, asOf }: Props) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const hidden = useAmountsHidden();
  const { average, averageDays, peak, max } = summarizeWeek(days);
  const todayIndex = days.length - 1;
  // 손쉬운 사용 글꼴에서는 칸이 좁아 "오늘"이 두 줄로 꺾인다: 그때는 오늘도 요일 한 글자로(굵게) 쓴다. 오늘은 막대 색으로도 구분된다.
  const { isLargeText } = useWindowLayout();

  return (
    <HomeCard gap={spacing.md}>
      <CardTitle
        title={t('home.weekTitle')}
        trailing={t('home.weekAverage', { days: averageDays, amount: hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(average) }) })}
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
                  opacity: index === todayIndex ? IN_PROGRESS_OPACITY : 1,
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
      <Column spacing={spacing.xxs} style={{ width: '100%' }}>
        {peak ? (
          <NativeText variant="subhead" tone="secondary">
            {t('home.weekInsight', { days: averageDays, day: formatWeekdayLong(peak.date) })}
          </NativeText>
        ) : null}
        <NativeText variant="caption" tone="secondary" tabular>
          {t('home.weekTodayInProgress', { time: formatClock(asOf) })}
        </NativeText>
      </Column>
    </HomeCard>
  );
}
