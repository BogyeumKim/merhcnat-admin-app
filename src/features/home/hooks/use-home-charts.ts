import { useState } from 'react';

import { useCurrentLanguage, useTranslation } from '@/shared/i18n';

import type { Amount } from '../components/amount-text';
import type { MonthCompareView } from '../components/month-compare';
import type { PaymentMixView } from '../components/payment-mix-card';
import type { SettlementWeekView } from '../components/settlement-week';
import type { WeekView } from '../components/week-chart';
import { businessWeek, emptyWeek, hiddenWeekBars, mixShares, pairRatios, weekBars } from '../model/charts';
import type { DashboardPreview } from '../model/dashboard-preview';
import { formatCompact, formatDay, formatMonth, formatWeekday } from '../model/format';
import { MIX_KEYS, type HomeSummary } from '../model/schemas';

type Input = {
  summary: HomeSummary | undefined;
  preview: DashboardPreview;
  /** 화면의 기준 날짜(수치를 가져온 날). */
  today: string;
  hidden: boolean;
  /** 금액 하나의 보이는 글자와 읽는 문장(없음 "-", 숨김 "••••••"). */
  amount: (value: number | null | undefined) => Amount;
};

const WEEK_LENGTH = 7;

/**
 * 홈 그림 네 개(7일 막대, 입금 띠, 월 비교, 결제 수단)의 표시 값. 금액을 숨기면 글자뿐 아니라 길이·비율과 스크린 리더 문장도 숨긴다.
 * 고른 날짜는 여기서 가진다: 접었다 펴서 카드가 다시 그려져도 선택이 남는다.
 */
export function useHomeCharts({ summary, preview, today, hidden, amount }: Input) {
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

  // 다음 입금은 서버 값이라 출시 빌드에서도 띠에 보인다. 나머지 날은 서버 계약 전이라 더미(개발) 또는 "-".
  const next = summary?.nextDepositAmount != null ? summary.nextDepositDate : undefined;
  const strip = businessWeek(today);
  const deposits = strip.days.map((date) => ({
    date,
    amount: date === next ? summary?.nextDepositAmount : summary && preview.deposits.find((deposit) => deposit.date === date)?.amount,
  }));
  const settlementTitle = t(strip.next ? 'home.settlementWeek.nextWeek' : 'home.settlementWeek.thisWeek');
  const settlementWeek: SettlementWeekView = {
    title: settlementTitle,
    summary: [
      settlementTitle,
      ...deposits.map(({ date, amount: value }) =>
        value == null
          ? `${formatDay(date, language)} ${t('home.settlementWeek.none')}`
          : `${formatDay(date, language)} ${amount(value).spoken} ${t(date < today ? 'home.settlementWeek.done' : 'home.settlementWeek.due')}`,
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

  const mix = summary?.paymentMix;
  const shares = mixShares(MIX_KEYS.map((key) => mix?.[key] ?? 0));
  // 금액이 아니라 건수로 본다: 결제와 취소가 상쇄돼 0원인 날은 "결제가 없어요"가 아니다.
  const noSales = !!summary && summary.approvalCount + summary.cancellationCount === 0;
  const mixRows = MIX_KEYS.map((key, index) => ({
    key,
    label: t(`home.mix.${key}`),
    amount: amount(mix?.[key]).shown,
    percent: !mix ? '' : hidden ? t('home.hiddenPart') : t('home.mix.percent', { percent: shares[index] }),
    share: hidden ? 0 : (shares[index] ?? 0),
  }));
  // 숨긴 상태에서는 "결제가 없어요"도 보이지 않는다(0원이 드러난다).
  const emptyHint = noSales && !hidden ? t('home.mix.empty') : undefined;
  const mixHint = summary && !mix ? t('home.mix.preparing') : emptyHint;
  const paymentMix: PaymentMixView = {
    title: t('home.mix.title'),
    hint: mixHint,
    rows: mixRows,
    summary: !summary
      ? t('home.notLoadedA11y')
      : (mixHint ??
        (hidden
          ? t('home.mix.hiddenA11y')
          : t('home.mix.a11y', { items: mixRows.map((row) => `${row.label} ${row.percent} ${row.amount}`).join(', ') }))),
  };

  return { week, settlementWeek, monthCompare, paymentMix };
}
