import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useAmountsHidden } from '@/shared/model/hide-amounts-store';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CardTitle, HomeCard, ROW_PADDING, RowDivider } from './home-card';
import type { SettlementDay } from '../model/dashboard-preview';
import { formatAmount, formatDayLabel, formatDayLabelLong } from '../model/format';

/** 값이 없는 칸의 표시. 스크린 리더는 "정보 없음"을 읽는다(내 가맹점·7일 카드와 같음). */
const NO_VALUE = '-';

type Status = 'done' | 'paidToday' | 'dueToday' | 'upcoming' | 'none';

/**
 * 상태는 입금 확인 여부(`paid`)와 날짜로 정한다. 오늘 건은 확인 전 "오늘 입금 예정", 확인 뒤 "오늘 입금 완료"
 * (날짜만으로 "오늘 입금"이라 하면 아직 들어오지 않은 돈을 들어온 것처럼 읽힌다. 국내 금융 앱 관행, 웹과 같은 기준, 2026-12-04).
 */
function statusOf(day: SettlementDay, today: string): Status {
  if (day.amount == null) return 'none';
  if (day.date === today) return day.paid ? 'paidToday' : 'dueToday';
  return day.paid ? 'done' : 'upcoming';
}

type Props = {
  /** 이번 주 월–금(늘 5칸). 입금이 없는 날은 `amount: null`. */
  days: readonly SettlementDay[];
  /** 기기 시간대 기준 오늘(ISO 날짜): 지난 입금·오늘·예정을 가른다. */
  today: string;
  /** 정산 달력 → 웹 정산 탭의 정산 달력(`WEB_PATHS.settlementCalendar`). */
  onOpenCalendar: () => void;
};

/**
 * "이번 주 정산" = 정산 달력 미니뷰(토스페이먼츠·캐시노트의 입금 예정 목록): 이번 주 월–금 다섯 행 [날짜 / 상태 | 금액]과 이번 주 합계.
 * 달력 격자 대신 행 목록인 이유: 요일 이름이 1/7 칸에 들어가야 하는 격자는 가장 큰 글꼴에서 글자가 세로로 쪼개진다(7일 카드와 같은 판단).
 * 오늘 입금은 옅은 action 바탕 이름표로 한 번만 강조한다. 뜻은 색이 아니라 상태 문구("입금 완료·오늘 입금 예정·오늘 입금 완료·입금 예정")로 전한다.
 * 빈 상태(이번 주 입금이 하나도 없음): 같은 다섯 행에 금액 "-", 합계 자리에 "이번 주 입금 예정이 없어요"(카드 높이 유지).
 */
export function SettlementWeekCard({ days, today, onOpenCalendar }: Props) {
  const { t } = useTranslation();
  const hidden = useAmountsHidden();
  const total = days.reduce((sum, day) => sum + (day.amount ?? 0), 0);
  const empty = days.every((day) => day.amount == null);
  const money = (value: number) => (hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(value) }));

  return (
    <HomeCard shape="list" gap={0} testID="home-settlement-week">
      <View>
        <CardTitle title={t('home.settlementTitle')} link={t('home.settlementLink')} onLink={onOpenCalendar} testID="home-settlement-calendar" />
        <AppText variant="subhead" tone="secondary" tabular style={{ paddingBottom: ROW_PADDING }}>
          {empty ? t('home.settlementEmpty') : t('home.settlementTotal', { amount: money(total) })}
        </AppText>
      </View>
      {days.map((day) => (
        <Fragment key={day.date}>
          <RowDivider />
          <SettlementRow day={day} status={statusOf(day, today)} hidden={hidden} />
        </Fragment>
      ))}
    </HomeCard>
  );
}

/** 하루 한 행. 스크린 리더에는 행 전체가 한 요소("12월 4일 금요일, 입금 예정, 1,300,000원"). */
function SettlementRow({ day, status, hidden }: { day: SettlementDay; status: Status; hidden: boolean }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const statusText = t(`home.settlementStatus.${status}`);
  const shown = day.amount == null ? NO_VALUE : hidden ? t('home.hiddenAmount') : t('home.amount', { amount: formatAmount(day.amount) });
  const spoken = day.amount == null ? t('home.noValue') : hidden ? t('home.hiddenAmountA11y') : shown;
  const isToday = status === 'paidToday' || status === 'dueToday';

  return (
    <View
      testID={`home-settlement-${day.date}`}
      accessible
      accessibilityLabel={`${formatDayLabelLong(day.date)}, ${statusText}, ${spoken}`}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: spacing.md,
        rowGap: spacing.xxs,
        paddingVertical: ROW_PADDING,
      }}>
      <View style={{ flexGrow: 1, gap: spacing.xxs, alignItems: 'flex-start' }}>
        <AppText variant={isToday ? 'fieldLabel' : 'subhead'} tone={status === 'done' || status === 'none' ? 'secondary' : 'default'}>
          {formatDayLabel(day.date)}
        </AppText>
        {isToday ? (
          <View
            style={{
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xxs,
              borderRadius: radius.sm,
              borderCurve: 'continuous',
              backgroundColor: colors.actionSurface,
            }}>
            <AppText variant="caption" tone="action">
              {statusText}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" tone="secondary">
            {statusText}
          </AppText>
        )}
      </View>
      <AppText variant="label" tone={status === 'done' || day.amount == null ? 'secondary' : 'default'} tabular>
        {shown}
      </AppText>
    </View>
  );
}
