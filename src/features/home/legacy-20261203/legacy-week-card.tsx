import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CardTitle, HomeCard } from '../components/home-card';
import { formatAmount, formatClock, formatWeekday, formatWeekdayLong } from '../model/format';
import { summarizeWeek } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

const CHART_HEIGHT = 110;
const BAR_GAP = spacing.sm + spacing.xxs;
/** 막대 위 모서리 반경(시안 6). */
const BAR_RADIUS = 6;
const MIN_BAR = 6;
/**
 * 오늘 막대(진행 중)는 action 색을 옅게 칠해 끝난 날과 구분한다(Stripe·Shopify 차트의 진행 중 구간 관례).
 * 다른 날보다 낮아 보여도 하루가 끝난 값으로 읽히지 않게 아래 캡션("HH:mm 기준 · 진행 중")으로도 알린다.
 */
const IN_PROGRESS_OPACITY = 0.45;

type Props = {
  /** 최근 7일, 오래된 순. 마지막 항목이 오늘. 서버가 보내지 않으면 모두 0원인 빈 틀(`emptyWeek`). */
  days: NonNullable<HomeSummary['weeklySales']>;
  /** 수치를 가져온 시각(ms): 오늘 막대가 언제까지의 값인지 캡션으로 알린다. */
  asOf: number;
};

/**
 * 최근 7일 막대(차트 라이브러리 없음): 오늘 막대만 옅은 action 색(진행 중), 나머지는 옅은 회색.
 * 제목 줄 오른쪽에 하루 평균(오늘 제외), 아래에 한 줄 해석("토요일 매출이 가장 많았어요")과 오늘이 진행 중이라는 캡션(기준 시각).
 * 막대·요일 칸은 폭을 계산하지 않고 칸마다 `flex: 1`로 카드 폭을 똑같이 나눈다.
 *
 * 빈 상태(7일 모두 0원이거나 서버가 보내지 않음, 화면 훅이 `emptyWeek`로 빈 틀을 준다): 카드는 그대로 두고 막대를 최소 높이로,
 * 요일 칸은 그대로 그린 뒤 하루 평균·해석·진행 중 캡션 대신 "아직 표시할 매출이 없어요" 한 줄(Stripe·Shopify 빈 차트 관례).
 * 받지 않은 값을 0원 평균으로 지어내지 않는다.
 */
export function LegacyWeekCard({ days, asOf }: Props) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const hidden = useAmountsHidden();
  const { average, averageDays, peak, max, empty } = summarizeWeek(days);
  const todayIndex = days.length - 1;

  return (
    <HomeCard gap={spacing.md}>
      <CardTitle
        title={t('home.weekTitle')}
        trailing={
          empty
            ? undefined
            : t('home.weekAverage', { days: averageDays, amount: hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(average) }) })
        }
      />
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: BAR_GAP, height: CHART_HEIGHT }}>
          {days.map((day, index) => (
            <View
              key={day.date}
              style={{
                flex: 1,
                height: Math.max(MIN_BAR, Math.round((day.amount / max) * CHART_HEIGHT)),
                borderTopLeftRadius: BAR_RADIUS,
                borderTopRightRadius: BAR_RADIUS,
                borderBottomLeftRadius: BAR_RADIUS / 3,
                borderBottomRightRadius: BAR_RADIUS / 3,
                backgroundColor: index === todayIndex ? colors.action : colors.separator,
                opacity: index === todayIndex ? IN_PROGRESS_OPACITY : 1,
              }}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: BAR_GAP }}>
          {days.map((day, index) => (
            <View key={day.date} style={{ flex: 1 }}>
              {index === todayIndex ? (
                <AppText variant="fieldLabel" center>
                  {t('home.weekToday')}
                </AppText>
              ) : (
                <AppText variant="caption" tone="secondary" center>
                  {formatWeekday(day.date)}
                </AppText>
              )}
            </View>
          ))}
        </View>
      </View>
      {empty ? (
        <AppText testID="home-week-empty" variant="subhead" tone="secondary">
          {t('home.salesEmpty')}
        </AppText>
      ) : (
        <View style={{ gap: spacing.xxs }}>
          {peak ? (
            <AppText variant="subhead" tone="secondary">
              {t('home.weekInsight', { days: averageDays, day: formatWeekdayLong(peak.date) })}
            </AppText>
          ) : null}
          <AppText variant="caption" tone="secondary" tabular>
            {t('home.weekTodayInProgress', { time: formatClock(asOf) })}
          </AppText>
        </View>
      )}
    </HomeCard>
  );
}
