import { perLanguage, type Language } from '@/shared/i18n';

const amountFormat = perLanguage((locale) => new Intl.NumberFormat(locale));
const monthDayFormat = perLanguage((locale) => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }));
const dayFormat = perLanguage((locale) => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', weekday: 'short' }));
const weekdayFormat = perLanguage((locale) => new Intl.DateTimeFormat(locale, { weekday: 'narrow' }));
const monthFormat = perLanguage((locale) => new Intl.DateTimeFormat(locale, { month: 'short' }));
/** 줄인 금액 단위(큰 순). iOS Hermes의 `Intl.NumberFormat`은 `notation: 'compact'`를 무시하고 전체 숫자를 내서 직접 줄인다. */
const compactUnits = perLanguage((locale) =>
  locale.startsWith('ko')
    ? ([[100_000_000, '억'], [10_000, '만']] as const)
    : ([[1_000_000, 'M'], [1_000, 'K']] as const),
);
const clockFormat = perLanguage((locale) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false }));

/** 천 단위 구분 기호를 넣은 전체 금액: 1,250,000. */
export const formatAmount = (value: number) => amountFormat().format(value);

// 날짜 글자는 언어를 꼭 받는다: 인자가 날짜뿐이면 React Compiler가 언어를 바꿔도 이전 글자를 다시 쓴다.
/** ISO 날짜의 월·일(ko: 11월 4일, en: Nov 4). */
export const formatMonthDay = (isoDate: string, language: Language) => monthDayFormat(language).format(new Date(`${isoDate}T00:00:00`));

/** 요일까지(ko: 12월 22일 (화), en: Tue, Dec 22). */
export const formatDay = (isoDate: string, language: Language) => dayFormat(language).format(new Date(`${isoDate}T00:00:00`));
/** 요일 한 글자(차트 칸, ko: 화, en: T). */
export const formatWeekday = (isoDate: string, language: Language) => weekdayFormat(language).format(new Date(`${isoDate}T00:00:00`));
/** 달 이름(ko: 12월, en: Dec). */
export const formatMonth = (isoDate: string, language: Language) => monthFormat(language).format(new Date(`${isoDate}T00:00:00`));
/** 좁은 칸의 줄인 금액(ko: 111만, en: 1.1M). 정확한 값은 스크린 리더 문장과 웹 정산 내역이 보인다. */
export function formatCompact(value: number, language?: Language): string {
  const unit = compactUnits(language).find(([size]) => Math.abs(value) >= size);
  if (!unit) return formatAmount(value);
  const scaled = value / unit[0];
  // 한 자리 수만 소수 한 자리까지(5.5만, 1.1M), 그 위는 정수(111만).
  return `${formatAmount(Math.abs(scaled) < 10 ? Math.round(scaled * 10) / 10 : Math.round(scaled))}${unit[1]}`;
}

/** 기기 시간대 기준 오늘의 ISO 날짜(YYYY-MM-DD). */
export { todayIsoDate } from '@/shared/lib/iso-date';

/** 타임스탬프의 시각(14:32). 한국 앱이 "기준 시각" 라벨에 쓰는 24시간제. */
export const formatClock = (timestamp: number) => clockFormat().format(new Date(timestamp));
