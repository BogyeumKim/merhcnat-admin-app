import { Column, Icon, Row } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden, useSetAmountsHidden } from '@/shared/model/hide-amounts-store';
import { spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { IconButton } from '@/shared/ui/icon-button';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { HomeCard } from './legacy-home-card';
import { formatAmount, formatClock } from '../model/format';
import { compareSales } from '../model/sales-math';
import type { HomeSummary } from '../model/schemas';

type Props = {
  summary: HomeSummary;
  /** 수치를 가져온 시각(ms). 새로고침 버튼과 함께 "14:40 기준"으로 표시한다. */
  updatedAt: number;
  /** 새로고침 진행 중: 기준 시각 대신 "새로고침 중"을 보여준다. */
  refreshing: boolean;
  onRefresh: () => void;
  /** 오늘 매출 → 웹 거래 탭의 오늘 거래내역. */
  onOpen: () => void;
};

/**
 * 대표 카드(시안의 숫자 1): "오늘 매출" 라벨, 큰 금액 하나, 어제 같은 시각과의 비교(서버가 보낸 경우), 승인·취소 건수와 기준 시각(눌러서 새로고침).
 * 라벨·금액을 누르면 오늘 거래내역이 열린다. 오른쪽 위 눈 아이콘은 모든 금액 숨기기/보기(홈 전체와 웹 탭이 같이 따른다).
 * 누르는 영역을 셋으로 나눈다: 카드 전체를 누르게 하면 VoiceOver가 안의 버튼까지 한 요소로 합친다.
 */
export function SummaryHero({ summary, updatedAt, refreshing, onRefresh, onOpen }: Props) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const hidden = useAmountsHidden();
  const setHidden = useSetAmountsHidden();
  // 손쉬운 사용 글꼴에서는 건수와 기준 시각을 위아래로 둔다(나란히 두면 둘 다 한두 글자씩 꺾였다, 접힌 Fold 2.0 실측).
  const { isLargeText } = useWindowLayout();
  const amount = t('home.amount', { amount: formatAmount(summary.todaySales) });
  const vsYesterday = compareSales(summary.todaySales, summary.yesterdaySalesToNow);
  const compareText = vsYesterday ? t(`home.todayCompare.${vsYesterday.direction}`, { percent: vsYesterday.percent }) : null;
  // 라벨·금액·비교 묶음은 버튼 하나로 읽힌다. 숨긴 금액은 읽지 않는다.
  const openLabel = [t('home.todaySales'), hidden ? t('home.hiddenAmountA11y') : amount, compareText, t('home.openDetails')]
    .filter(Boolean)
    .join(', ');
  const Meta = isLargeText ? Column : Row;

  return (
    <HomeCard shape="hero" gap={spacing.sm}>
      <Row alignment="start" spacing={spacing.sm} style={{ width: '100%' }}>
        {/* 바깥 칸은 남는 폭만 차지하고(눈 버튼을 밀어내지 않게), 누르는 요소는 안쪽 `Row` 한 겹에 둔다(기준 시각 버튼과 같은 구조).
            미해결(iOS, Duo XCTest 실측): 이 버튼의 접근성 이름이 바깥 스크롤 영역에 붙고 버튼은 안쪽 문구("오늘 매출", 금액)를 물려받아 읽힌다.
            폭·Spacer·selectable을 빼도 같았다. 금액은 누르는 영역 안이라 길게 눌러 복사(selectable)를 두지 않는다. */}
        <Column modifiers={FILL_ROW}>
          <Row
            testID="home-sales-detail"
            alignment="start"
            onPress={onOpen}
            modifiers={pressableA11y(openLabel)}
            style={{ paddingVertical: spacing.xs }}>
            <Column spacing={spacing.sm}>
              <NativeText variant="label" tone="secondary">
                {t('home.todaySales')}
              </NativeText>
              <NativeText variant="display" tabular>
                {hidden ? t('home.hiddenAmount') : amount}
              </NativeText>
              {compareText ? (
                <NativeText variant="subhead" tone="secondary" tabular>
                  {compareText}
                </NativeText>
              ) : null}
            </Column>
          </Row>
        </Column>
        <IconButton
          testID="home-hide-amounts"
          icon={hidden ? icons.amountsShow : icons.amountsHide}
          label={hidden ? t('home.showAmounts') : t('home.hideAmounts')}
          size={18}
          weight="medium"
          color={colors.secondaryText}
          onPress={() => setHidden(!hidden)}
        />
      </Row>
      <Meta alignment={isLargeText ? 'start' : 'center'} spacing={isLargeText ? 0 : spacing.sm} style={{ width: '100%' }}>
        <Column modifiers={isLargeText ? undefined : FILL_ROW}>
          <NativeText variant="subhead" tone="secondary" tabular>
            {t('home.counts', { approvals: summary.approvalCount, cancellations: summary.cancellationCount })}
          </NativeText>
        </Column>
        <Row
          testID="home-refresh"
          alignment="center"
          spacing={spacing.xs}
          onPress={onRefresh}
          modifiers={pressableA11y(t('home.refresh'))}
          style={{ paddingVertical: spacing.sm + spacing.xs, paddingLeft: isLargeText ? 0 : spacing.sm }}>
          <NativeText variant="subhead" tone="secondary" tabular>
            {refreshing ? t('home.refreshing') : t('home.asOf', { time: formatClock(updatedAt) })}
          </NativeText>
          <Icon name={icons.refresh} size={14} color={colors.secondaryText} />
        </Row>
      </Meta>
    </HomeCard>
  );
}
