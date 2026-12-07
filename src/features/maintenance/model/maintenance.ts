import { z } from 'zod';

import { perLanguage, type Language } from '@/shared/i18n';

const isoDate = z.iso.datetime({ offset: true });

const dateFormat = perLanguage(
  (locale) => new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' })
);

/**
 * "11월 3일(화) 오후 7:53"(en: "Tue, November 3 at 7:53 PM")처럼 앱 언어로. 값이 없거나 잘못됐으면 `null`(그 행을 숨긴다).
 * 한국어 `Intl`은 요일 괄호 앞에 공백을 넣으므로("3일 (화)") 디자인에 맞게 붙인다.
 */
export function formatMaintenanceDate(value: string | undefined, language: Language): string | null {
  const parsed = isoDate.safeParse(value);
  if (!parsed.success) return null;
  const text = dateFormat(language).format(new Date(parsed.data));
  return language.startsWith('ko') ? text.replace(' (', '(') : text;
}
