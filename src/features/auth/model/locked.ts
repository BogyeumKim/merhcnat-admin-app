import { z } from 'zod';

import { perLanguage } from '@/shared/i18n';

const isoDate = z.iso.datetime({ offset: true });

const lockedAtFormatters = perLanguage((locale) => ({
  time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false }),
  day: new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric' }),
}));

/** 오늘 잠겼으면 "오늘 14:05", 아니면 "11월 3일 14:05"(앱 언어로). 시각을 모르면 `null`. */
export function formatLockedAt(value: string | undefined, today: string, now = new Date()): string | null {
  const parsed = isoDate.safeParse(value);
  if (!parsed.success) return null;
  const date = new Date(parsed.data);
  const formatters = lockedAtFormatters();
  const time = formatters.time.format(date);
  if (date.toDateString() === now.toDateString()) return `${today} ${time}`;
  return `${formatters.day.format(date)} ${time}`;
}
