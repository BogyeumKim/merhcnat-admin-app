// 홈 날짜 경계: 부가세 확정신고 기한(`nextVatDeadline`) 1/25 당일·다음 날, 7/25 당일·다음 날, 12/31.
import { nextVatDeadline } from '@/features/home/model/vat-deadline';

// 기기 시간대 기준 그날 정오(자정 경계의 시간대 영향 없이 날짜만 본다).
const at = (iso: string) => new Date(`${iso}T12:00:00`).getTime();

test('부가세 신고 기한 경계', () => {
  expect(nextVatDeadline(at('2027-01-25'))).toEqual({ date: '2027-01-25', period: 'second', daysLeft: 0 });
  expect(nextVatDeadline(at('2027-01-26'))).toEqual({ date: '2027-07-25', period: 'first', daysLeft: 180 });
  expect(nextVatDeadline(at('2027-07-25'))).toEqual({ date: '2027-07-25', period: 'first', daysLeft: 0 });
  expect(nextVatDeadline(at('2027-07-26'))).toEqual({ date: '2028-01-25', period: 'second', daysLeft: 183 });
  expect(nextVatDeadline(at('2026-12-31'))).toEqual({ date: '2027-01-25', period: 'second', daysLeft: 25 });
});
