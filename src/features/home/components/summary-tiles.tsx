import { Column, Row } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useWindowLayout } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';

import { HomeCard } from './home-card';
import { formatAmount, formatMonthDay, todayIsoDate } from '../model/format';
import { compareSales } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

const FULL_WIDTH = { width: '100%' } as const;
/**
 * 이보다 좁은 창(접힌 Galaxy Fold 344dp 등)은 타일을 위아래로 쌓는다. 반 폭(약 118dp)에는 "36,480,000원"(20 굵게)이
 * 한 줄에 들어가지 않아 "원"만 다음 줄로 꺾였다(Fold 접힘 실측). 360dp 이상 폰은 시안대로 나란히 둔다.
 * 두 칸 대시보드(`dashboardColumns` 2)에서는 타일이 한 칸 안에 들어가 칸 폭이 폰보다 좁을 수 있어(600dp 창이면 약 280dp) 늘 쌓는다.
 */
const TILE_ROW_MIN_WIDTH = 360;

type Tile = { key: string; testID: string; label: string; value: string; spoken: string; sub?: string; onPress: () => void };

/**
 * 대표 카드 아래 작은 타일 두 개(시안의 숫자 2·3): 입금 예정, 이번 달 매출. 각 타일은 라벨·금액·한 줄 보조 문구로 같은 모양이다.
 * 폰에서는 반반 나란히 두고, 손쉬운 사용 글꼴(`isLargeText`)·아주 좁은 창·두 칸 대시보드에서는 위아래로 쌓는다(반 폭에서는 금액이 꺾인다).
 */
export function SummaryTiles({
  summary,
  onDeposit,
  onMonth,
}: {
  summary: HomeSummary;
  onDeposit: () => void;
  onMonth: () => void;
}) {
  const { t } = useTranslation();
  const hidden = useAmountsHidden();
  const { isLargeText, width, dashboardColumns } = useWindowLayout();
  const paired = !isLargeText && dashboardColumns === 1 && width >= TILE_ROW_MIN_WIDTH;
  const money = (value: number) => (hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(value) }));
  /** 스크린 리더용 금액: 숨김이면 점(••••••) 대신 "금액 숨김". */
  const spokenMoney = (value: number) => (hidden ? t('home.hiddenAmountA11y') : t('home.amount', { amount: formatAmount(value) }));

  const depositDate = summary.nextDepositDate;
  const hasDeposit = summary.nextDepositAmount != null && depositDate != null;
  const today = todayIsoDate();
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

  const Pair = paired ? Row : Column;

  return (
    <Pair spacing={spacing.sm + spacing.xs} style={FULL_WIDTH}>
      {tiles.map((tile) => (
        <Column key={tile.key} modifiers={paired ? FILL_ROW : undefined} style={paired ? undefined : FULL_WIDTH}>
          <HomeCard
            shape="tile"
            gap={spacing.xs}
            onPress={tile.onPress}
            label={[tile.label, tile.spoken, tile.sub].filter(Boolean).join(', ')}
            testID={tile.testID}>
            <NativeText variant="subhead" tone="secondary">
              {tile.label}
            </NativeText>
            <NativeText variant="figure" tabular>
              {tile.value}
            </NativeText>
            {tile.sub ? (
              <NativeText variant="caption" tone="secondary">
                {tile.sub}
              </NativeText>
            ) : null}
          </HomeCard>
        </Column>
      ))}
    </Pair>
  );
}
