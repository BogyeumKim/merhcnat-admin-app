// 홈 날짜 경계 자체 검사. 실행: `npm run check:dates` (Node 23.6+ 타입 제거로 .ts를 바로 불러온다).
// 부가세 확정신고 기한(`nextVatDeadline`): 1/25 당일·다음 날, 7/25 당일·다음 날, 12/31.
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

// 기기 시간대 기준 그날 정오(자정 경계의 시간대 영향 없이 날짜만 본다).
const at = (iso) => new Date(`${iso}T12:00:00`).getTime();

assert.deepEqual(nextVatDeadline(at('2027-01-25')), { date: '2027-01-25', period: 'second', daysLeft: 0 });
assert.deepEqual(nextVatDeadline(at('2027-01-26')), { date: '2027-07-25', period: 'first', daysLeft: 180 });
assert.deepEqual(nextVatDeadline(at('2027-07-25')), { date: '2027-07-25', period: 'first', daysLeft: 0 });
assert.deepEqual(nextVatDeadline(at('2027-07-26')), { date: '2028-01-25', period: 'second', daysLeft: 183 });
assert.deepEqual(nextVatDeadline(at('2026-12-31')), { date: '2027-01-25', period: 'second', daysLeft: 25 });

console.log('check:dates ok');
