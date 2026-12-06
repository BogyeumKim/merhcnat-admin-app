import { z } from 'zod';

/** `GET /api/home/summary` `data` (docs/backend-contract/home-summary.md). 금액은 원 단위 정수. */
export const homeSummarySchema = z.object({
  storeName: z.string(),
  /** 선택. 여러 가맹점 계정이 보는 가맹점 수: 홈 상단 "전체 가맹점" 옆. */
  merchantCount: z.number().int().nullish(),
  todaySales: z.number().int(),
  /** 예정된 정산이 아직 없음: 두 필드 모두 없거나 null. */
  nextDepositAmount: z.number().int().nullish(),
  /** ISO 날짜(YYYY-MM-DD). */
  nextDepositDate: z.string().nullish(),
  monthSales: z.number().int(),
  /** 선택. 지난달 1일부터 같은 날까지의 매출: "지난달 같은 날보다 4% 많아요" 비교에 쓴다. 없으면 비교 문구를 생략한다. */
  lastMonthSalesToDate: z.number().int().nullish(),
  /** 선택. 어제 0시부터 지금 시각까지의 매출: 대표 카드의 "어제 이 시간보다 +N원". 없으면 문구를 생략한다. */
  yesterdaySalesToNow: z.number().int().nullish(),
  /** 아래 블록은 선택 사항: 서버가 보내지 않아도 카드는 그대로 두고 카드 안 빈 상태를 보인다(모든 계정 같은 틀). */
  failedCount: z.number().int().nullish(),
  /** 아직 처리되지 않은 결제 취소 요청 건수("확인할 일" 행, 0이면 숨김). */
  pendingCancelRequestCount: z.number().int().nullish(),
  /** 최근 7일, 오래된 순. 마지막 항목이 오늘. 홈은 첫 결제 안내를 보일지 가르는 데만 쓴다(차트는 웹 리포트). */
  weeklySales: z.array(z.object({ date: z.string(), amount: z.number().int() })).nullish(),
  /** 가맹점 상태: 정상이 아니면 홈 "확인할 일"에 "가맹점 상태 확인 필요" 행. 상세 정보는 웹 전체메뉴(가맹점 정보)가 보인다. */
  store: z.object({ normal: z.boolean() }).nullish(),
});

export type HomeSummary = z.infer<typeof homeSummarySchema>;
