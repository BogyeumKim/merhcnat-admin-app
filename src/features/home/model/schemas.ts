import { z } from 'zod';

/** 0시부터 23시까지의 금액(한국 시간). */
const hoursSchema = z.array(z.number().int()).length(24);

/** `GET /api/home/summary` `data` (docs/backend-contract/home-summary.md). 금액은 원 단위 정수. */
/** 홈 공지 행이 가리키는 공지(누르면 웹 공지 상세). `date`는 계약에 있지만 앱은 쓰지 않는다. */
const noticeRefSchema = z.object({ id: z.string(), title: z.string(), date: z.string().nullish() });

export const homeSummarySchema = z.object({
  /** 최대 100자. 서버가 앞뒤 공백·줄바꿈을 지우지 않는다. */
  storeName: z.string().trim(),
  /** 선택. 단일 가맹점 계정의 MID: 상단 상호를 누르면 웹 가맹점 정보 상세(`/menu/merchant-info/:mid`). 없으면 가맹점 정보 첫 화면. */
  merchantId: z.string().nullish(),
  /** 선택. 여러 가맹점 계정이 보는 가맹점 수: 홈 상단 "전체 가맹점" 옆. */
  merchantCount: z.number().int().nullish(),
  todaySales: z.number().int(),
  /** 오늘 결제·취소 건수: 대표 카드의 "결제 38건 · 취소 2건". */
  approvalCount: z.number().int(),
  cancellationCount: z.number().int(),
  /** 오늘 포함 가장 가까운 입금(취소·수수료·부가세·선지급을 뺀 정산 금액, 지급보류는 빠지지 않는다). 예정이 없으면 두 필드 모두 없다: 조회 실패와는 `deposits`로 구분한다(`nextDepositOf`). */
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
  /** 선택. 시간대별 매출: 오늘(합 = `todaySales`)과 어제 하루. 취소는 취소한 시각에 빠져 음수일 수 있다. 모양이 틀리면 없는 것으로 본다(`weeklySales`와 같은 이유). */
  salesByHour: z.object({ today: hoursSchema, yesterday: hoursSchema }).nullish().catch(undefined),
  /** 선택. 오늘 승인의 평균·최대 금액(승인이 없으면 필드 생략)과 취소한 금액(양수, 없으면 0). */
  paymentStats: z
    .object({ average: z.number().int().nullish(), largest: z.number().int().nullish(), canceled: z.number().int() })
    .nullish()
    .catch(undefined),
  /** 이번 주 월요일부터 다음 주 금요일까지 입금이 있는 날만. 빈 배열은 입금 없음, 필드 없음은 조회 실패다. */
  deposits: z
    .array(z.object({ date: z.iso.date(), amount: z.number().int() }))
    .nullish()
    .catch(undefined),
  /** 정산에 반영된 마지막 거래일. 정산 자료는 자정이 지난 뒤 배치가 만들어, 그 전에는 어제 거래의 입금이 빠져 있다(`settlementPending`). */
  salesThrough: z.iso.date().nullish().catch(undefined),
  /** 아래 건수는 조회에 실패하면 서버가 보내지 않는다(0과 다르다). */
  failedCount: z.number().int().nullish(),
  /** 보류 중인 지급 건수(웹 지급보류 목록과 같은 기준). */
  payoutHoldCount: z.number().int().nullish(),
  /** 가맹점 상태: 정상이 아니면 홈 "확인할 일"에 "가맹점 상태 확인 필요" 행. 상세 정보는 웹 전체메뉴(가맹점 정보)가 보인다. */
  store: z.object({ normal: z.boolean() }).nullish(),
  /** 선택. 보이는 일반 공지 중 가장 최근 글(홈 "공지" 카드의 최근 공지 행). 없으면 보내지 않는다. */
  latestNotice: noticeRefSchema.nullish(),
  /** 오늘 무이자 할부가 되는 카드사 수(홈 "공지" 카드의 무이자 행). 0은 없음, 필드 없음은 모르는 값이다. */
  interestFreeCount: z.number().int().nonnegative().nullish(),
});

export type HomeSummary = z.infer<typeof homeSummarySchema>;

/** 다음 입금: 있으면 날짜와 금액, 예정이 없으면 `null`, 서버가 입금을 조회하지 못했으면 `undefined`. */
export function nextDepositOf({ deposits, nextDepositDate, nextDepositAmount }: HomeSummary) {
  if (deposits == null) return undefined;
  return nextDepositDate != null && nextDepositAmount != null ? { date: nextDepositDate, amount: nextDepositAmount } : null;
}

/**
 * 어제 거래가 아직 정산에 반영되지 않았는지. 이때는 입금 금액이 있어도 일부이거나 오늘을 건너뛴 값이라 보이지 않는다.
 * 어제는 기기 시계가 아니라 서버 기준(`weeklySales`의 마지막이 오늘)이다. 둘 중 하나라도 없으면 판단하지 않는다.
 */
export function settlementPending({ salesThrough, weeklySales }: HomeSummary) {
  const yesterday = weeklySales?.at(-2)?.date;
  return salesThrough != null && yesterday !== undefined && salesThrough < yesterday;
}

/** `GET /api/notifications/unread-count`: 홈 종 버튼의 빨간 점. */
export const unreadCountSchema = z.object({ unreadCount: z.number().int().nonnegative() });
