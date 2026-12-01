import { Column } from '@expo/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useWindowLayout } from '@/shared/theme';
import { EqualHeightRow } from '@/shared/ui/equal-height-row';
import { useEqualHeights } from '@/shared/ui/equal-heights';
import { NativeText } from '@/shared/ui/native-text';

import { HomeCard } from './legacy-home-card';
import { TILE_ROW_MIN_WIDTH } from './legacy-tile-metrics';
import { formatAmount, formatMonthDay, todayIsoDate } from '../model/format';
import { compareSales } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

const FULL_WIDTH = { width: '100%' } as const;
const TILE_GAP = spacing.sm + spacing.xs;

type Tile = { key: string; testID: string; label: string; value: string; spoken: string; sub?: string; onPress: () => void };

/**
 * 대표 카드 아래 작은 타일 두 개(시안의 숫자 2·3): 입금 예정, 이번 달 매출. 각 타일은 라벨·금액·한 줄 보조 문구로 같은 모양이다.
 * 칸이 넓으면 반반 나란히 두고, 반 폭에 금액이 한 줄로 들어가지 않는 칸·손쉬운 사용 글꼴(`isLargeText`)에서는 위아래로 쌓는다
 * (반 폭에서는 금액이 숫자 중간이나 "원" 앞에서 꺾였다). 칸 폭은 창 폭에서 좌우 safe area(접힌 Duo 오른쪽 카메라 84pt)를 빼고 칸 수로 나눈 값,
 * 필요한 폭(`TILE_ROW_MIN_WIDTH`)은 글꼴 배율만큼 늘린다. 배치 자체는 칸이 부모 폭을 나눈다. 영어 금액은 웹 탭과 같은 Intl 표기("₩28,430,000")라 한국어와 길이가 같다.
 * 나란할 때는 두 타일 높이를 같게 맞춘다(`useEqualHeights`): 한쪽 보조 문구만 두 줄이 되어도 짧은 쪽이 늘어난다.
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
  const { isLargeText, width, fontScale, dashboardColumns } = useWindowLayout();
  const insets = useSafeAreaInsets();
  const columnWidth = (width - insets.left - insets.right) / dashboardColumns;
  const paired = !isLargeText && columnWidth >= TILE_ROW_MIN_WIDTH * fontScale;
  const equal = useEqualHeights();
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

  const cells = tiles.map((tile, index) => (
        <Column key={tile.key} modifiers={paired ? equal.cellModifiers : undefined} style={paired ? undefined : FULL_WIDTH}>
          <HomeCard
            shape="tile"
            gap={spacing.xs}
            equalHeight={paired ? equal.slot(index) : undefined}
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
  ));

  return paired ? (
    <EqualHeightRow spacing={TILE_GAP}>{cells}</EqualHeightRow>
  ) : (
    <Column spacing={TILE_GAP} style={FULL_WIDTH}>
      {cells}
    </Column>
  );
}
