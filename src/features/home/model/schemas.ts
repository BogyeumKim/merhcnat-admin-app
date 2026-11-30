import { z } from 'zod';

/** `GET /api/home/summary` `data` (docs/backend-contract/home-summary.md). 금액은 원 단위 정수. */
export const homeSummarySchema = z.object({
  storeName: z.string(),
  /** 선택. 가맹점 계정(단일)의 가맹점 아이디: 홈 상단 상호 아래 작은 글씨. */
  merchantId: z.string().nullish(),
  /** 선택. 여러 가맹점 계정이 보는 가맹점 수: 홈 상단 "전체 가맹점" 옆. */
  merchantCount: z.number().int().nullish(),
  todaySales: z.number().int(),
  approvalCount: z.number().int(),
  cancellationCount: z.number().int(),
  /** 예정된 정산이 아직 없음: 두 필드 모두 없거나 null. */
  nextDepositAmount: z.number().int().nullish(),
  /** ISO 날짜(YYYY-MM-DD). */
  nextDepositDate: z.string().nullish(),
  monthSales: z.number().int(),
  /** 선택. 지난달 1일부터 같은 날까지의 매출: "지난달 같은 날보다 4% 많아요" 비교에 쓴다. 없으면 비교 문구를 생략한다. */
  lastMonthSalesToDate: z.number().int().nullish(),
  /** 선택. 어제 0시부터 지금 시각까지의 매출: 대표 카드의 "어제 이 시간보다 N% 많아요". 없으면 문구를 생략한다. */
  yesterdaySalesToNow: z.number().int().nullish(),
  latestNotice: z
    .object({ id: z.union([z.string(), z.number()]).transform(String), title: z.string(), date: z.string() })
    .nullish(),
  /** 아래 블록은 선택 사항: 서버가 보내지 않으면 해당 카드를 표시하지 않는다. */
  failedCount: z.number().int().nullish(),
  /** 아직 처리되지 않은 결제 취소 요청 건수("확인할 일" 행, 0이면 숨김). */
  pendingCancelRequestCount: z.number().int().nullish(),
  /** 최근 7일, 오래된 순. 마지막 항목이 오늘. */
  weeklySales: z.array(z.object({ date: z.string(), amount: z.number().int() })).nullish(),
  /** 오늘 결제수단별 매출(서버가 정한 표시 이름과 금액, 많은 순). 비율은 앱이 합계로 계산한다. */
  paymentMethodSales: z.array(z.object({ name: z.string(), amount: z.number().int() })).nullish(),
  store: z
    .object({ normal: z.boolean(), bizNo: z.string(), settlementCycle: z.string(), settlementAccount: z.string(), services: z.string() })
    .nullish(),
});

export type HomeSummary = z.infer<typeof homeSummarySchema>;
