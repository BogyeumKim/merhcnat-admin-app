// 홈 차트 계산: 막대 높이·비율·날짜 칸. 빈 값, 모두 0, 취소가 결제보다 많은 날(음수)을 포함한다.
import { businessWeek, emptyWeek, gridColumns, hiddenWeekBars, mixShares, pairRatios, weekBars } from '@/features/home/model/charts';
import { formatCompact } from '@/features/home/model/format';
import { homeSummarySchema, nextDepositOf } from '@/features/home/model/schemas';

jest.mock('@/shared/lib/storage', () => ({ STORAGE_KEYS: {}, storage: { getString: () => 'ko' } }));

test('막대: 가장 큰 날이 전체 높이, 0원은 최소 높이, 없는 값은 막대 없음', () => {
  expect(weekBars([50, 100, 0, null])).toEqual({
    maxValue: 100,
    zeroAt: 0,
    bars: [{ base: 0, value: 50 }, { base: 0, value: 100 }, { base: 0, value: 4 }, null],
  });
});

test('막대: 음수인 날은 0선 아래로 내려가고 전체가 축을 넘지 않는다', () => {
  const { maxValue, zeroAt, bars } = weekBars([60, -40]);
  expect({ maxValue, zeroAt }).toEqual({ maxValue: 100, zeroAt: 40 });
  expect(bars).toEqual([{ base: 40, value: 60 }, { base: 0, value: 40 }]);
});

test('막대: 모두 0이거나 모두 음수·없음이어도 축이 0이 되지 않는다', () => {
  for (const amounts of [[0, 0], [-10, -20], [null, null], [-10, 0]]) {
    const { maxValue, bars } = weekBars(amounts);
    expect(maxValue).toBeGreaterThan(0);
    if (amounts.every((amount) => !amount)) expect(maxValue).toBe(1);
    for (const bar of bars) if (bar) expect(bar.base + bar.value).toBeLessThanOrEqual(maxValue + 1e-9);
  }
});

test('비율: 합은 늘 100, 음수는 0, 모두 0이면 0', () => {
  expect(mixShares([1, 1, 1])).toEqual([34, 33, 33]);
  expect(mixShares([680, 310, 160, 60, 40]).reduce((sum, share) => sum + share, 0)).toBe(100);
  expect(mixShares([300, -100, 100])).toEqual([75, 0, 25]);
  expect(mixShares([0, 0])).toEqual([0, 0]);
  expect(mixShares([])).toEqual([]);
});

test('두 막대: 큰 쪽이 1, 음수·없음은 0', () => {
  expect(pairRatios(50, 100)).toEqual({ current: 0.5, previous: 1 });
  expect(pairRatios(-5, null)).toEqual({ current: 0, previous: 0 });
});

test('7일 칸은 오늘로 끝나고 달을 넘는다', () => {
  const days = emptyWeek('2026-03-02').map(({ date }) => date);
  expect(days).toHaveLength(7);
  expect([days[0], days[6]]).toEqual(['2026-02-24', '2026-03-02']);
});

test('정산 띠: 평일은 이번 주 월–금, 주말은 다음 주', () => {
  expect(businessWeek('2026-12-23')).toEqual({ days: ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'], next: false });
  for (const weekend of ['2026-12-26', '2026-12-27']) {
    expect(businessWeek(weekend)).toMatchObject({ next: true, days: expect.arrayContaining(['2026-12-28', '2027-01-01']) });
  }
});

test('격자: 칸이 좁아지면(좁은 창·큰 글꼴) 다음 후보로 줄인다', () => {
  expect(gridColumns([4, 2], 303, 68)).toBe(4);
  expect(gridColumns([4, 2], 303, 68 * 2)).toBe(2);
  expect(gridColumns([4, 2], 303, 68 * 3.1)).toBe(1);
});

test('줄인 금액: 한국어 만·억, 영어 K·M, 작은 값은 그대로, 음수 유지', () => {
  const amounts = [1_110_000, 55_000, 9_900, 230_000_000, -1_200_000];
  expect(amounts.map((value) => formatCompact(value, 'ko'))).toEqual(['111만', '5.5만', '9,900', '2.3억', '-120만']);
  expect(amounts.map((value) => formatCompact(value, 'en'))).toEqual(['1.1M', '55K', '9.9K', '230M', '-1.2M']);
});

test('weeklySales는 없거나 모양이 틀려도 요약 전체를 실패시키지 않는다', () => {
  const summary = { storeName: '테스트 가맹점', todaySales: -1000, approvalCount: 0, cancellationCount: 1, monthSales: 0 };
  expect(homeSummarySchema.parse(summary).weeklySales).toBeUndefined();
  expect(homeSummarySchema.parse({ ...summary, weeklySales: [{ date: 'x', amount: 1 }] }).weeklySales).toBeUndefined();
  const weeklySales = [{ date: '2026-12-23', amount: -1000 }];
  expect(homeSummarySchema.parse({ ...summary, weeklySales }).weeklySales).toEqual(weeklySales);
});

test('금액 숨김: 막대는 모두 같은 높이·같은 색이라 어느 날이 많은지 알 수 없다', () => {
  const { neutral, bars } = hiddenWeekBars(7);
  expect(neutral).toBe(true);
  expect(new Set(bars.map((bar) => JSON.stringify(bar))).size).toBe(1);
});

test('결제 수단: 모양이 틀리면 없는 것으로 보고 나머지 요약은 살린다', () => {
  const summary = { storeName: '가', todaySales: 100, approvalCount: 1, cancellationCount: 0, monthSales: 100 };
  const paymentMix = { credit: 150, debit: -50, other: 0 };
  expect(homeSummarySchema.parse({ ...summary, paymentMix }).paymentMix).toEqual(paymentMix);
  expect(homeSummarySchema.parse({ ...summary, paymentMix: { credit: 100 } })).toMatchObject({ todaySales: 100, paymentMix: undefined });
});

test('다음 입금: 예정 없음(null)과 조회 실패(undefined)를 구분하고 음수는 그대로 둔다', () => {
  const summary = { storeName: '가', todaySales: 0, approvalCount: 0, cancellationCount: 0, monthSales: 0 };
  const next = (extra: object) => nextDepositOf(homeSummarySchema.parse({ ...summary, ...extra }));
  expect(next({})).toBeUndefined();
  expect(next({ deposits: [{ date: 'x', amount: 1 }] })).toBeUndefined();
  expect(next({ deposits: [] })).toBeNull();
  expect(next({ deposits: [{ date: '2026-12-24', amount: -500 }], nextDepositDate: '2026-12-24', nextDepositAmount: -500 })).toEqual({ date: '2026-12-24', amount: -500 });
});
