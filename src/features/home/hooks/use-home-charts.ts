import { useState } from 'react';

import { useCurrentLanguage, useTranslation } from '@/shared/i18n';

import type { Amount } from '../components/amount-text';
import type { HourlySalesView } from '../components/hourly-sales-card';
import type { MonthCompareView } from '../components/month-compare';
import type { SettlementWeekView } from '../components/settlement-week';
import type { WeekView } from '../components/week-chart';
import { businessWeek, emptyWeek, hiddenWeekBars, HOUR_SLOTS, hourBars, pairRatios, peakSlot, slotSums, weekBars } from '../model/charts';
import { formatCompact, formatDay, formatMonth, formatWeekday } from '../model/format';
import { nextDepositOf, settlementPending, type HomeSummary } from '../model/schemas';

type Input = {
  summary: HomeSummary | undefined;
  /** 화면의 기준 날짜(수치를 가져온 날). */
  today: string;
  hidden: boolean;
  /** 금액 하나의 보이는 글자와 읽는 문장(없음 "-", 숨김 "••••••"). */
  amount: (value: number | null | undefined) => Amount;
};

const WEEK_LENGTH = 7;

/**
 * 홈 그림 네 개(7일 막대, 입금 띠, 월 비교, 시간대별 매출)의 표시 값. 금액을 숨기면 글자뿐 아니라 길이·비율과 스크린 리더 문장도 숨긴다.
 * 고른 날짜는 여기서 가진다: 접었다 펴서 카드가 다시 그려져도 선택이 남는다.
 */
export function useHomeCharts({ summary, today, hidden, amount }: Input) {
  const { t } = useTranslation();
  const language = useCurrentLanguage();
  const [selected, setSelected] = useState<string | null>(null);

  const weekly = summary?.weeklySales?.length === WEEK_LENGTH ? summary.weeklySales : null;
  const days = weekly ?? emptyWeek(today);
  const picked = weekly?.find(({ date }) => date === selected);
  const total = weekly?.reduce((sum, day) => sum + day.amount, 0);
  const best = weekly?.reduce((top, day) => (day.amount > top.amount ? day : top));
  const quiet = weekly?.every((day) => day.amount === 0) ?? false;
  const week: WeekView = {
    bars: weekly && hidden ? hiddenWeekBars(WEEK_LENGTH) : weekBars(days.map((day) => day.amount)),
    summary: !weekly || !best
      ? t('home.week.failedA11y')
      : hidden
        ? t('home.week.hiddenA11y')
        : quiet
          ? t('home.week.emptyA11y')
          : t('home.week.a11y', { total: amount(total).spoken, date: formatDay(best.date, language), amount: amount(best.amount).spoken }),
    caption: picked ? formatDay(picked.date, language) : quiet && !hidden ? t('home.week.empty') : t('home.week.title'),
    amount: amount(picked ? picked.amount : total),
    days: days.map((day) => ({ date: day.date, weekday: formatWeekday(day.date, language), label: `${formatDay(day.date, language)}, ${amount(day.amount).spoken}` })),
    selected: picked?.date ?? null,
    onSelect: weekly ? (date) => setSelected((current) => (current === date ? null : date)) : undefined,
  };

  // 정산 전이면 오늘부터의 입금은 일부 금액일 수 있어 비운다. 지난 날은 이미 정해진 값이다.
  const pending = summary !== undefined && settlementPending(summary);
  const next = summary && !pending ? nextDepositOf(summary)?.date : undefined;
  const strip = businessWeek(today);
  const deposits = strip.days.map((date) => ({
    date,
    amount: pending && date >= today ? undefined : summary?.deposits?.find((deposit) => deposit.date === date)?.amount,
  }));
  const settlementTitle = t(strip.next ? 'home.settlementWeek.nextWeek' : 'home.settlementWeek.thisWeek');
  const settlementWeek: SettlementWeekView = {
    title: settlementTitle,
    summary: [
      settlementTitle,
      ...deposits.map(({ date, amount: value }) =>
        value == null
          ? `${formatDay(date, language)} ${t(pending && date >= today ? 'home.settlementPending' : summary?.deposits ? 'home.settlementWeek.none' : 'home.settlementWeek.unknown')}`
          : // 지난 날은 금액만 읽는다: 이체가 끝났는지는 서버도 모른다.
            [formatDay(date, language), amount(value).spoken, date < today ? '' : t('home.settlementWeek.due')].filter(Boolean).join(' '),
      ),
    ].join(', '),
    days: deposits.map(({ date, amount: value }) => ({
      date,
      weekday: date === today ? t('home.settlementWeek.today') : formatWeekday(date, language),
      dayOfMonth: String(Number(date.slice(8))),
      amount: value == null ? '-' : hidden ? '•••' : formatCompact(value, language),
      today: date === today,
      next: date === next,
    })),
  };

  const lastMonth = summary?.lastMonthSalesToDate;
  const ratios = pairRatios(summary?.monthSales ?? null, lastMonth ?? null);
  const firstOfMonth = `${today.slice(0, 8)}01`;
  const previousMonth = new Date(`${firstOfMonth}T00:00:00`);
  previousMonth.setMonth(previousMonth.getMonth() - 1);
  const monthRows = [
    { key: 'current', label: formatMonth(firstOfMonth, language), ratio: summary && !hidden ? ratios.current : null },
    {
      key: 'previous',
      label: t('home.monthCompare.lastMonth', { month: formatMonth(`${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}-01`, language) }),
      amount: amount(lastMonth).shown,
      ratio: lastMonth != null && !hidden ? ratios.previous : null,
    },
  ] as const;
  const monthCompare: MonthCompareView = {
    rows: monthRows,
    summary: `${monthRows[1].label}, ${amount(lastMonth).spoken}`,
  };

  const byHour = summary?.salesByHour;
  const todaySlots = slotSums(byHour?.today ?? []);
  const yesterdaySlots = slotSums(byHour?.yesterday ?? []);
  const peak = peakSlot(todaySlots);
  const peakName = peak === undefined ? undefined : t(`home.hours.slots.h${peak}`);
  // 숨긴 상태에서는 언제 많이 팔렸는지도, 매출이 없다는 것도 드러내지 않는다.
  const shownPeak = hidden ? t('home.hiddenPart') : peakName;
  const headline = !byHour ? t('home.hours.failed') : shownPeak ? t('home.hours.peak', { slot: shownPeak }) : t('home.hours.empty');
  const stats = summary?.paymentStats;
  // 오늘 승인이 없으면 평균과 최대 금액이 없다: 못 불러온 것과 다르게 읽는다.
  const statAmount = (value: number | null | undefined): Amount => (stats && value == null ? { shown: '-', spoken: t('home.hours.noPayment') } : amount(value));
  const hourlySales: HourlySalesView = {
    title: t('home.hours.title'),
    headline,
    summary: byHour && hidden ? t('home.hours.hiddenA11y') : headline,
    bars: byHour && hidden ? hiddenWeekBars(HOUR_SLOTS.length * 2) : hourBars(yesterdaySlots, todaySlots),
    legend: { yesterday: t('home.hours.yesterday'), today: t('home.hours.today') },
    ticks: HOUR_SLOTS.filter((_, index) => index % 2 === 0).map((hour) => t('home.hours.tick', { hour })),
    stats: [
      { key: 'average', icon: 'averagePayment', label: t('home.hours.average'), amount: statAmount(stats?.average) },
      { key: 'largest', icon: 'largestPayment', label: t('home.hours.largest'), amount: statAmount(stats?.largest) },
      { key: 'canceled', icon: 'canceledAmount', label: t('home.hours.canceled'), amount: statAmount(stats?.canceled) },
    ],
  };

  return { week, settlementWeek, monthCompare, hourlySales };
}
