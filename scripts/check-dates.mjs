// 홈 날짜 경계 자체 검사. 실행: `npm run check:dates` (Node 23.6+ 타입 제거로 .ts를 바로 불러온다).
// 1) 부가세 확정신고 기한(`nextVatDeadline`): 1/25 당일·다음 날, 7/25 당일·다음 날, 12/31.
// 2) 이번 주 정산 행 상태(`statusOf`): 오늘 건의 입금 확인 전·후, 지난 날·앞날·입금 없음.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// 앱 코드의 확장자 없는 상대 경로(`./iso-date`)를 .ts로 찾는다(Metro와 같은 해석).
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
});

const { nextVatDeadline } = await import('../src/features/home/model/vat-deadline.ts');
const { statusOf } = await import('../src/features/home/model/settlement-status.ts');

// 기기 시간대 기준 그날 정오(자정 경계의 시간대 영향 없이 날짜만 본다).
const at = (iso) => new Date(`${iso}T12:00:00`).getTime();

assert.deepEqual(nextVatDeadline(at('2027-01-25')), { date: '2027-01-25', period: 'second', daysLeft: 0 });
assert.deepEqual(nextVatDeadline(at('2027-01-26')), { date: '2027-07-25', period: 'first', daysLeft: 180 });
assert.deepEqual(nextVatDeadline(at('2027-07-25')), { date: '2027-07-25', period: 'first', daysLeft: 0 });
assert.deepEqual(nextVatDeadline(at('2027-07-26')), { date: '2028-01-25', period: 'second', daysLeft: 183 });
assert.deepEqual(nextVatDeadline(at('2026-12-31')), { date: '2027-01-25', period: 'second', daysLeft: 25 });

const today = '2026-12-04';
assert.equal(statusOf({ date: today, amount: 1_110_000, paid: false }, today), 'dueToday');
assert.equal(statusOf({ date: today, amount: 1_110_000, paid: true }, today), 'paidToday');
assert.equal(statusOf({ date: '2026-12-03', amount: 600_000, paid: true }, today), 'done');
assert.equal(statusOf({ date: '2026-12-07', amount: 2_390_000, paid: false }, today), 'upcoming');
assert.equal(statusOf({ date: today, amount: null, paid: false }, today), 'none');

console.log('check:dates ok');
