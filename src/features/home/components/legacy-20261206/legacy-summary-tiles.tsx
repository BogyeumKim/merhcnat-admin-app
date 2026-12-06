import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { HomeCard } from './legacy-home-card';
import { formatAmount, formatMonthDay } from '../../model/format';
import { compareSales } from '../../model/sales-math';
import type { HomeSummary } from '../../model/schemas';

const TILE_GAP = spacing.sm + spacing.xs;

type Tile = { key: string; testID: string; label: string; value: string; spoken: string; sub?: string; onPress: () => void };

/**
 * 대표 카드 아래 작은 타일 두 개: 입금 예정, 이번 달 매출. 각 타일은 라벨·금액·한 줄 보조 문구로 같은 모양이다.
 * 타일은 남는 폭을 나눠 갖고, 두 타일이 한 줄에 다 들어가지 않으면 두 번째 타일이 아래 줄로 내려간다(`flexWrap`, 폭 계산 없음).
 * 같은 줄의 두 타일 높이는 행의 기본 `alignItems: 'stretch'`가 맞춘다.
 */
export function SummaryTiles({
  summary,
  today,
  onDeposit,
  onMonth,
}: {
  summary: HomeSummary;
  /**
   * 기준 날짜(ISO, 화면 훅이 수치를 가져온 시각으로 정한다. 정산 카드와 같은 값). 입금 타일의 "오늘 입금 예정"/"다음 입금"을 가른다.
   * 여기서 시계를 직접 읽지 않는다: React Compiler가 렌더 중 `todayIsoDate()` 결과를 요약 값이 바뀔 때까지 캐시해, 자정 전에 그린 화면은
   * 어제 날짜로 "다음 입금"을, 접기·펼치기(칸 수 변경)로 다시 마운트된 화면은 "오늘 입금 예정"을 보였다(펼친·접힌 Duo, 2026-12-04).
   */
  today: string;
  onDeposit: () => void;
  onMonth: () => void;
}) {
  const { t } = useTranslation();
  const hidden = useAmountsHidden();
  const money = (value: number) => (hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(value) }));
  /** 스크린 리더용 금액: 숨김이면 점(••••••) 대신 "금액 숨김". */
  const spokenMoney = (value: number) => (hidden ? t('home.hiddenAmountA11y') : t('home.amount', { amount: formatAmount(value) }));

  const depositDate = summary.nextDepositDate;
  const hasDeposit = summary.nextDepositAmount != null && depositDate != null;
  const month = compareSales(summary.monthSales, summary.lastMonthSalesToDate);

  const tiles: Tile[] = [
    {
      key: 'deposit',
      testID: 'home-deposit',
      label: hasDeposit && depositDate === today ? t('home.depositToday') : t('home.nextDeposit'),
      value: hasDeposit && summary.nextDepositAmount != null ? money(summary.nextDepositAmount) : t('home.noDeposit'),
      spoken: hasDeposit && summary.nextDepositAmount != null ? spokenMoney(summary.nextDepositAmount) : t('home.noDeposit'),
      sub: hasDeposit ? t('home.depositOn', { date: formatMonthDay(depositDate) }) : undefined,
      onPress: onDeposit,
    },
    {
      key: 'month',
      testID: 'home-month-detail',
      label: t('home.monthSales'),
      value: money(summary.monthSales),
      spoken: spokenMoney(summary.monthSales),
      sub: month ? t(`home.monthCompare.${month.direction}`, { percent: month.percent }) : t('home.monthSince', { date: formatMonthDay(`${today.slice(0, 8)}01`) }),
      onPress: onMonth,
    },
  ];

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: TILE_GAP }}>
      {tiles.map((tile) => (
        <HomeCard
          key={tile.key}
          shape="tile"
          gap={spacing.xs}
          onPress={tile.onPress}
          label={[tile.label, tile.spoken, tile.sub].filter(Boolean).join(', ')}
          testID={tile.testID}
          style={{ flexGrow: 1 }}>
          <AppText variant="subhead" tone="secondary">
            {tile.label}
          </AppText>
          <AppText variant="figure" tabular>
            {tile.value}
          </AppText>
          {tile.sub ? (
            <AppText variant="caption" tone="secondary">
              {tile.sub}
            </AppText>
          ) : null}
        </HomeCard>
      ))}
    </View>
  );
}
