import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CardTitle, HomeCard } from './home-card';
import { formatAmount, formatClock, formatDayLabel, formatDayLabelLong, formatWeekdayLong } from '../model/format';
import { summarizeWeek } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

/** 막대 굵기(장식용 그래픽, 글자 영역이 아니다). 끝은 반원. */
const BAR_THICKNESS = 6;
/**
 * 오늘 막대(진행 중)는 action 색을 옅게 칠해 끝난 날과 구분한다(Stripe·Shopify 차트의 진행 중 구간 관례).
 * 다른 날보다 짧아 보여도 하루가 끝난 값으로 읽히지 않게 아래 캡션("HH:mm 기준 · 진행 중")으로도 알린다.
 */
const IN_PROGRESS_OPACITY = 0.45;
/** 값이 없는 칸의 표시. 스크린 리더는 "-" 대신 "정보 없음"을 읽는다(내 가맹점 카드와 같음). */
const NO_VALUE = '-';

type Day = NonNullable<HomeSummary['weeklySales']>[number];

type Props = {
  /** 최근 7일, 오래된 순. 마지막 항목이 오늘. 서버가 보내지 않으면 모두 0원인 빈 틀(`emptyWeek`). */
  days: NonNullable<HomeSummary['weeklySales']>;
  /** 수치를 가져온 시각(ms): 오늘 값이 언제까지의 값인지 캡션으로 알린다. */
  asOf: number;
};

/**
 * 최근 7일 매출 = 가로 막대 목록(bar list, 차트 라이브러리 없음): 하루가 한 행이고 오늘이 맨 위(최신 순, 거래·정산 목록과 같은 방향).
 * 행마다 [날짜(요일) | 금액] 한 줄 + 아래에 금액 비례 막대. 날짜 이름이 1/7 칸에 들어갈 필요가 없어 어떤 글꼴 크기에서도
 * 글자가 세로로 쪼개지지 않는다(이전 세로 막대 차트는 가장 큰 글꼴에서 "Thu"/"Today"가 한 글자씩 쌓였다).
 * 한 줄에 안 들어가면 금액이 날짜 아래 줄로 내려간다(`flexWrap`). 막대 폭은 7일 최댓값 대비 비율(%)이고 측정하지 않는다.
 * 금액이 글자로 보이므로 목록 자체가 차트의 텍스트 대안(W3C 복잡한 이미지의 데이터 표)이고, 행마다 스크린 리더가
 * "11월 26일 목요일, 125,000원"처럼 한 번에 읽는다. 제목 줄 오른쪽에 "지난 6일 평균"(오늘은 진행 중이라 뺀 완료된 날들의 평균, 라벨에 날 수를 밝힌다), 아래에 한 줄 해석과 오늘이 진행 중이라는 캡션.
 *
 * 빈 상태(7일 모두 0원이거나 서버가 보내지 않음, 화면 훅이 `emptyWeek`로 빈 틀을 준다): 같은 7행을 그리되 금액은 "-",
 * 막대는 점 하나, 해석·캡션·평균 대신 "아직 표시할 매출이 없어요" 한 줄. 받지 않은 값을 0원으로 지어내지 않는다.
 */
export function WeekCard({ days, asOf }: Props) {
  const { t } = useTranslation();
  const hidden = useAmountsHidden();
  const { average, averageDays, peak, max, empty } = summarizeWeek(days);
  const todayDate = days.at(-1)?.date;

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
      <View testID="home-week-list" style={{ gap: spacing.sm + spacing.xs }}>
        {[...days].reverse().map((day) => (
          <DayRow key={day.date} day={day} isToday={day.date === todayDate} ratio={empty ? 0 : day.amount / max} empty={empty} hidden={hidden} />
        ))}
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

type DayRowProps = {
  day: Day;
  isToday: boolean;
  /** 7일 최댓값 대비 비율(0~1). 막대 폭이 된다. */
  ratio: number;
  empty: boolean;
  hidden: boolean;
};

/** 하루 한 행: [날짜 | 금액] 줄(공간이 모자라면 금액이 아래 줄로) + 금액 비례 막대. 스크린 리더에는 행 전체가 한 요소. */
function DayRow({ day, isToday, ratio, empty, hidden }: DayRowProps) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const name = isToday ? t('home.weekToday') : formatDayLabel(day.date);
  const spokenName = isToday ? t('home.weekToday') : formatDayLabelLong(day.date);
  const amount = t('home.amount', { amount: formatAmount(day.amount) });
  const shown = empty ? NO_VALUE : hidden ? t('home.hiddenAmount') : amount;
  const spoken = empty ? t('home.noValue') : hidden ? t('home.hiddenAmountA11y') : amount;

  return (
    <View testID={`home-week-day-${day.date}`} accessible accessibilityLabel={`${spokenName}, ${spoken}`} style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.md, rowGap: spacing.xxs }}>
        <AppText variant={isToday ? 'fieldLabel' : 'subhead'} tone={isToday ? 'default' : 'secondary'} style={{ flexGrow: 1 }}>
          {name}
        </AppText>
        <AppText variant="label" tone={empty ? 'secondary' : 'default'} tabular>
          {shown}
        </AppText>
      </View>
      <View
        style={{
          width: `${Math.round(ratio * 100)}%`,
          minWidth: BAR_THICKNESS,
          height: BAR_THICKNESS,
          borderRadius: BAR_THICKNESS / 2,
          backgroundColor: isToday ? colors.action : colors.separator,
          opacity: isToday ? IN_PROGRESS_OPACITY : 1,
        }}
      />
    </View>
  );
}
