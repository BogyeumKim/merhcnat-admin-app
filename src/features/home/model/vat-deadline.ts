import { todayIsoDate } from '@/shared/lib/iso-date';

export type VatPeriod = 'first' | 'second';

export type VatDeadline = {
  /** 신고·납부 기한(ISO 날짜). */
  date: string;
  /** 1기(1–6월분, 7월 25일까지) 또는 2기(7–12월분, 다음 해 1월 25일까지) 확정신고. */
  period: VatPeriod;
  /** 오늘부터 기한까지 남은 날(기한 당일 0). */
  daysLeft: number;
};

/**
 * 다음 부가가치세 확정신고 기한(2026-12-03 홈 표준안, 가정 값). 개인 일반과세자의 법정 기한(1기 7월 25일, 2기 다음 해 1월 25일)만 쓴다.
 * 법인 예정신고(4·10월), 간이과세자(1월만), 기한이 주말·공휴일이면 다음 영업일로 밀리는 규칙은 반영하지 않았다:
 * 사업자 과세 유형과 국세청 확정 일정은 서버가 주는 값으로 바꾼다(`docs/pending-decisions.md` 11).
 */
export function nextVatDeadline(asOf: number): VatDeadline {
  const now = new Date(asOf);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const year = today.getFullYear();
  // 올해 1월 25일(지난해 2기) → 올해 7월 25일(1기) → 다음 해 1월 25일(올해 2기) 중 오늘 이후 첫 기한.
  const nextYearSecond = { date: new Date(year + 1, 0, 25), period: 'second' as const };
  const candidates: { date: Date; period: VatPeriod }[] = [
    { date: new Date(year, 0, 25), period: 'second' },
    { date: new Date(year, 6, 25), period: 'first' },
  ];
  const next = candidates.find((candidate) => candidate.date.getTime() >= today.getTime()) ?? nextYearSecond;
  const daysLeft = Math.round((next.date.getTime() - today.getTime()) / 86_400_000);
  return { date: todayIsoDate(next.date), period: next.period, daysLeft };
}
