import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CardTitle, HomeCard } from './home-card';
import type { SalesReport } from '../model/dashboard-preview';
import { formatAmount } from '../model/format';
import { compareSales } from '../model/sales-math';

/** 비교 막대 굵기(7일 목록과 같은 6, 끝은 반원). */
const BAR_THICKNESS = 6;
/** 시간대 미니 차트 높이. 장식 그래픽이라 글꼴 크기를 따르지 않는다(값은 아래 문장·스크린 리더 문장이 전한다). */
const HOURLY_HEIGHT = 56;
/** 0원 칸도 보이는 최소 막대 높이. */
const MIN_COLUMN = 3;
/** 막대 위 모서리(데이터 끝만 둥글게, 바닥은 기준선에 붙인다). */
const COLUMN_RADIUS = 4;
/** 시간대 한 칸의 시간(2시간 × 12칸 = 24시간). */
const HOURS_PER_BUCKET = 2;
/** 축 눈금: 처음·가운데·끝만(칸마다 이름을 두면 큰 글꼴에서 1/12 칸에 들어가지 않는다). */
const HOUR_TICKS = [0, 12, 24] as const;
const NO_VALUE = '-';

type Props = {
  /** 매출 리포트 미리보기. `null`이면 빈 상태. */
  report: SalesReport | null;
  /** 리포트 → 웹 거래 탭의 매출 리포트(`WEB_PATHS.salesReport`). */
  onOpen: () => void;
};

/**
 * 매출 리포트 미리보기(Shopify·Square 홈의 리포트 위젯, 토스페이먼츠 매출 리포트): 이번 주와 지난주 같은 기간 두 행 비교 막대
 * + 증감 한 줄 + 시간대별(2시간 단위) 미니 막대와 가장 많이 팔린 시간 한 줄. 자세한 분석은 웹 리포트로 보낸다.
 * 색은 하나만 쓴다: 이번 주·가장 바쁜 시간대는 action, 나머지는 `separator`(강조 하나 + 맥락). 뜻은 늘 글자로도 전한다.
 * 빈 상태(값 없음·모두 0원): 같은 두 행(금액 "-", 막대는 점)과 같은 미니 차트 틀(최소 높이 막대), 증감 대신 "아직 표시할 매출이 없어요".
 */
export function SalesReportCard({ report, onOpen }: Props) {
  const { t } = useTranslation();
  const hidden = useAmountsHidden();
  const hourly = report?.hourly ?? Array.from({ length: 24 / HOURS_PER_BUCKET }, () => 0);
  const empty = report == null || (report.thisWeek <= 0 && report.lastWeekToDate <= 0);
  const scale = Math.max(1, report?.thisWeek ?? 0, report?.lastWeekToDate ?? 0);
  const compare = report ? compareSales(report.thisWeek, report.lastWeekToDate) : null;
  const peakIndex = hourly.reduce((best, value, index) => (value > (hourly[best] ?? 0) ? index : best), 0);
  const hasHourly = hourly.some((value) => value > 0);
  const peakText = hasHourly
    ? t('home.reportPeak', { from: peakIndex * HOURS_PER_BUCKET, to: (peakIndex + 1) * HOURS_PER_BUCKET })
    : t('home.salesEmpty');

  return (
    <HomeCard gap={spacing.md} testID="home-report">
      <CardTitle title={t('home.reportTitle')} link={t('home.reportLink')} onLink={onOpen} testID="home-report-open" />
      <View style={{ gap: spacing.sm + spacing.xs }}>
        <CompareRow
          name={t('home.reportThisWeek')}
          amount={report?.thisWeek ?? 0}
          ratio={empty ? 0 : (report?.thisWeek ?? 0) / scale}
          emphasis
          empty={empty}
          hidden={hidden}
        />
        <CompareRow
          name={t('home.reportLastWeek')}
          amount={report?.lastWeekToDate ?? 0}
          ratio={empty ? 0 : (report?.lastWeekToDate ?? 0) / scale}
          emphasis={false}
          empty={empty}
          hidden={hidden}
        />
        <AppText testID="home-report-compare" variant="subhead" tone="secondary">
          {empty || !compare ? t('home.salesEmpty') : t(`home.reportCompare.${compare.direction}`, { percent: compare.percent })}
        </AppText>
      </View>
      <HourlyChart hourly={hourly} peakIndex={hasHourly ? peakIndex : -1} summary={peakText} showSummary={hasHourly} />
    </HomeCard>
  );
}

type CompareRowProps = { name: string; amount: number; ratio: number; emphasis: boolean; empty: boolean; hidden: boolean };

/** [기간 | 금액] 한 줄 + 금액 비례 가로 막대(7일 목록 행과 같은 모양). 스크린 리더에는 행 전체가 한 요소. */
function CompareRow({ name, amount, ratio, emphasis, empty, hidden }: CompareRowProps) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const money = t('home.amount', { amount: formatAmount(amount) });
  const shown = empty ? NO_VALUE : hidden ? t('home.hiddenAmount') : money;
  const spoken = empty ? t('home.noValue') : hidden ? t('home.hiddenAmountA11y') : money;

  return (
    <View accessible accessibilityLabel={`${name}, ${spoken}`} style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.md, rowGap: spacing.xxs }}>
        <AppText variant={emphasis ? 'fieldLabel' : 'subhead'} tone={emphasis ? 'default' : 'secondary'} style={{ flexGrow: 1 }}>
          {name}
        </AppText>
        <AppText variant={emphasis ? 'figure' : 'label'} tone={empty || !emphasis ? 'secondary' : 'default'} tabular>
          {shown}
        </AppText>
      </View>
      <View
        style={{
          width: `${Math.round(ratio * 100)}%`,
          minWidth: BAR_THICKNESS,
          height: BAR_THICKNESS,
          borderRadius: BAR_THICKNESS / 2,
          backgroundColor: emphasis ? colors.action : colors.separator,
        }}
      />
    </View>
  );
}

/**
 * 시간대별 미니 막대(차트 라이브러리 없음): 12칸이 `flex: 1`로 폭을 똑같이 나누고 높이만 금액 비례. 축 이름은 처음·가운데·끝 세 개뿐.
 * 막대 묶음은 그림 하나로 보고 스크린 리더에는 요약 문장(가장 많이 팔린 시간)을 읽힌다. 같은 문장이 아래 글로도 보인다.
 */
function HourlyChart({
  hourly,
  peakIndex,
  summary,
  showSummary,
}: {
  hourly: readonly number[];
  /** 강조할 칸. 값이 없으면 -1(강조 없음). */
  peakIndex: number;
  /** 스크린 리더 문장(가장 많이 팔린 시간 또는 빈 상태). */
  summary: string;
  /** 빈 상태 문구는 위 비교 줄이 이미 보이므로 아래에 다시 쓰지 않는다. */
  showSummary: boolean;
}) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const max = Math.max(1, ...hourly);

  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="label" tone="secondary">
        {t('home.reportHourlyTitle')}
      </AppText>
      <View
        testID="home-report-hourly"
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${t('home.reportHourlyTitle')}, ${summary}`}
        style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs, height: HOURLY_HEIGHT }}>
          {hourly.map((value, index) => (
            <View
              // 시간대 칸은 순서가 곧 정체성이다(0–2시, 2–4시 …).
              key={index * HOURS_PER_BUCKET}
              style={{
                flex: 1,
                height: Math.max(MIN_COLUMN, Math.round((value / max) * HOURLY_HEIGHT)),
                borderTopLeftRadius: COLUMN_RADIUS,
                borderTopRightRadius: COLUMN_RADIUS,
                backgroundColor: index === peakIndex ? colors.action : colors.separator,
              }}
            />
          ))}
        </View>
        <View style={{ height: 1, backgroundColor: colors.hairline }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: spacing.sm }}>
          {HOUR_TICKS.map((hour) => (
            <AppText key={hour} variant="caption" tone="secondary" tabular>
              {t('home.reportHourTick', { hour })}
            </AppText>
          ))}
        </View>
      </View>
      {showSummary ? (
        <AppText variant="subhead" tone="secondary">
          {summary}
        </AppText>
      ) : null}
    </View>
  );
}
