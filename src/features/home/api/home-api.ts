import { apiJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import { todayIsoDate } from '../model/format';
import { homeSummarySchema, type HomeSummary } from '../model/schemas';

/** 개발용 더미: 오늘로 끝나는 최근 7일 매출(오래된 순). 요일 막대가 실제 요일과 맞게 날짜를 오늘 기준으로 만든다. */
const MOCK_WEEK = [1820000, 2050000, 2690000, 3400000, 2960000, 2140000, 1254000];

function mockSummary(): HomeSummary {
  const day = (offset: number) => todayIsoDate(new Date(Date.now() - offset * 24 * 60 * 60 * 1000));
  return {
    storeName: '테스트 가맹점',
    merchantId: 'merchant-0001',
    merchantCount: 1284,
    todaySales: 1254000,
    approvalCount: 38,
    cancellationCount: 2,
    nextDepositAmount: 1182000,
    nextDepositDate: day(0),
    monthSales: 36480000,
    lastMonthSalesToDate: 35080000,
    // 선지급 배너는 정산 주기 데이터 위치가 정해질 때까지 숨긴다(docs/pending-decisions.md 8번).
    prepayAvailable: false,
    latestNotice: { id: '1', title: '11월 정산 일정 안내', date: day(3) },
    failedCount: 2,
    weeklySales: MOCK_WEEK.map((amount, index) => ({ date: day(MOCK_WEEK.length - 1 - index), amount })),
    recentTransactions: [
      { id: '1', cardName: '신한카드', merchantName: '테스트 가맹점 A', time: '14:32', installment: '일시불', canceled: false, amount: 18000 },
      { id: '2', cardName: 'KB국민카드', merchantName: '테스트 가맹점 B', time: '14:10', installment: '3개월', canceled: false, amount: 52000 },
      { id: '3', cardName: '현대카드', merchantName: '테스트 가맹점 A', time: '13:58', installment: '일시불', canceled: true, amount: 12000 },
    ],
    store: { normal: true, bizNo: '123-45-*****', settlementCycle: 'D+N 영업일', settlementAccount: '국민은행 ••1234', services: '키인결제 · SMS결제' },
  };
}

/** `GET /api/home/summary` (Bearer): 이 계정의 홈 화면 수치. 서버가 토큰으로 범위를 정한다. */
export async function fetchHomeSummary(): Promise<HomeSummary> {
  // 개발 전용 대체 데이터(`EXPO_PUBLIC_API_MOCK=1`). 서버 없이 홈 화면을 보여주기 위한 더미 수치.
  // 단일·여러 가맹점 계정이 같은 값을 받고, 어느 필드를 보일지는 화면이 범위(`homeScopeOf`)로 정한다.
  if (__DEV__ && env.apiMock) return mockSummary();
  return apiJson('/api/home/summary', homeSummarySchema);
}
