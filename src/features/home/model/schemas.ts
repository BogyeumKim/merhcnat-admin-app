import { z } from 'zod';

/** 오늘 결제 수단 묶음(서버 `paymentMix`의 키). 서버가 카드 구분값으로만 나눈다: 간편결제도 구분값이 있으면 신용·체크에 들어가고, 없으면 `other`. */
export const MIX_KEYS = ['credit', 'debit', 'other'] as const;
export type MixKey = (typeof MIX_KEYS)[number];

/** `GET /api/home/summary` `data` (docs/backend-contract/home-summary.md). 금액은 원 단위 정수. */
/** 홈 공지 행이 가리키는 공지(누르면 웹 공지 상세). `date`는 계약에 있지만 앱은 쓰지 않는다. */
const noticeRefSchema = z.object({ id: z.string(), title: z.string(), date: z.string().nullish() });

export const homeSummarySchema = z.object({
  storeName: z.string(),
  /** 선택. 단일 가맹점 계정의 MID: 상단 상호를 누르면 웹 가맹점 정보 상세(`/menu/merchant-info/:mid`). 없으면 가맹점 정보 첫 화면. */
  merchantId: z.string().nullish(),
  /** 선택. 여러 가맹점 계정이 보는 가맹점 수: 홈 상단 "전체 가맹점" 옆. */
  merchantCount: z.number().int().nullish(),
  todaySales: z.number().int(),
  /** 오늘 결제·취소 건수: 대표 카드의 "결제 38건 · 취소 2건". */
  approvalCount: z.number().int(),
  cancellationCount: z.number().int(),
  /** 예정된 정산이 아직 없음: 두 필드 모두 없거나 null. */
  nextDepositAmount: z.number().int().nullish(),
  /** ISO 날짜(YYYY-MM-DD). */
  nextDepositDate: z.string().nullish(),
  monthSales: z.number().int(),
  /** 선택. 지난달 1일부터 같은 날까지의 매출: "지난달 같은 날보다 4% 많아요" 비교에 쓴다. 없으면 비교 문구를 생략한다. */
  lastMonthSalesToDate: z.number().int().nullish(),
  /** 선택. 어제 0시부터 지금 시각까지의 매출: 대표 카드의 "어제 이 시간보다 +N원". 없으면 문구를 생략한다. */
  yesterdaySalesToNow: z.number().int().nullish(),
  /**
   * 선택. 최근 7일 매출(오래된 순, 마지막이 오늘): 대표 카드의 막대. 취소가 더 많은 날은 음수다.
   * 차트 하나 때문에 홈 전체가 실패하지 않게, 모양이 틀리면 없는 것으로 본다(빈 막대).
   */
  weeklySales: z
    .array(z.object({ date: z.iso.date(), amount: z.number().int() }))
    .nullish()
    .catch(undefined),
  /** 선택. 오늘 매출의 결제 수단별 금액(합 = `todaySales`). 취소가 더 많은 묶음은 음수다. 모양이 틀리면 없는 것으로 본다(`weeklySales`와 같은 이유). */
  paymentMix: z
    .object({ credit: z.number().int(), debit: z.number().int(), other: z.number().int() })
    .nullish()
    .catch(undefined),
  /** 아래 블록은 선택 사항: 서버가 보내지 않아도 카드는 그대로 두고 카드 안 빈 상태를 보인다(모든 계정 같은 틀). */
  failedCount: z.number().int().nullish(),
  /** 아직 처리되지 않은 결제 취소 요청 건수("확인할 일" 행, 0이면 숨김). */
  pendingCancelRequestCount: z.number().int().nullish(),
  /** 가맹점 상태: 정상이 아니면 홈 "확인할 일"에 "가맹점 상태 확인 필요" 행. 상세 정보는 웹 전체메뉴(가맹점 정보)가 보인다. */
  store: z.object({ normal: z.boolean() }).nullish(),
  /** 선택. 보이는 일반 공지 중 가장 최근 글(홈 "공지" 카드의 최근 공지 행). 없으면 보내지 않는다. */
  latestNotice: noticeRefSchema.nullish(),
  /** 선택. 보이는 카드사 무이자 할부 안내 중 가장 최근 글(홈 "공지" 카드의 무이자 행). 없으면 보내지 않는다. */
  installmentNotice: noticeRefSchema.nullish(),
});

export type HomeSummary = z.infer<typeof homeSummarySchema>;
