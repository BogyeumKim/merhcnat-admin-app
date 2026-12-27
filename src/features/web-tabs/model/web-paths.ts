import { z } from 'zod';

import type { BridgeWebTab } from '@/shared/ui/web-screen';

/**
 * 웹 탭 이름(`src/app/(tabs)/`의 라우트 이름)과 그 탭 WebView가 여는 웹 SPA의 탭 루트. 두 값은 같은 문자열이다.
 */
export const WEB_TAB_ROOTS = { transactions: '/transactions', settlement: '/settlement', menu: '/menu' } as const satisfies Record<
  BridgeWebTab,
  `/${string}`
>;

export type WebTab = keyof typeof WEB_TAB_ROOTS;
export type WebPath = `/${string}`;

/**
 * 앱이 여는 웹 경로(홈 카드 → `openWebTab`). 웹 라우트가 바뀌면 여기만 고친다(웹 세션과 합의한 값, `docs/architecture/webview.md`).
 * 경로·쿼리에 토큰을 넣지 않는다. id는 경로 한 칸으로 인코딩한다.
 */
export const WEB_PATHS = {
  transactions: '/transactions/history',
  todaySales: '/transactions/history?period=today',
  failedTransactions: '/transactions/failed',
  todayFailed: '/transactions/failed?period=today',
  /** 정산 탭의 정산 달력(입금 예정일별 금액). 웹 세션 확정 경로(2026-12-03). */
  settlementHistory: '/settlement/history',
  /** 지급보류 목록(홈 "확인할 일"). 웹 세션 확정 경로(2026-12-03). */
  payoutHolds: '/settlement/payout-holds',
  /** 매출 리포트(전주 대비·시간대·요일). 웹 세션 확정 경로(2026-12-03). */
  salesReport: '/transactions/sales-report',
  /** 홈 "이번 달 매출" 카드가 여는 월간 리포트: 누른 금액과 같은 기간이 열린다(쿼리가 없으면 웹이 주간부터 보인다). */
  monthSalesReport: '/transactions/sales-report?period=month',
  depositReport: '/settlement/deposit-report',
  vatReport: '/settlement/vat-report',
  /** 가맹점 정보 첫 화면(1곳이면 웹이 바로 상세, 여러 곳이면 가맹점 목록). */
  merchantInfo: '/menu/merchant-info',
  merchantInfoDetail: (mid: string) => `/menu/merchant-info/${encodeURIComponent(mid)}`,
  /** 알림함(토스식 받은 알림 목록, 홈 종 버튼). 전체메뉴 탭 카탈로그 안 경로(2026-12-06 사용자 결정, 웹 세션이 더미로 만든다). */
  notifications: '/menu/notifications',
  /** 카드사 무이자 할부(홈 공지 카드의 무이자 행). 첫 화면이 오늘 진행 중인 행사다. */
  interestFree: '/menu/interest-free',
  notices: '/menu/notices',
  notice: (id: string) => `/menu/notices/${encodeURIComponent(id)}`,
  faq: '/menu/faq',
} as const satisfies Record<string, WebPath | ((id: string) => WebPath)>;

/** 웹과 같은 한도. */
const MAX_PATH_LENGTH = 512;
/** `/`로 시작하는 경로 + 쿼리에 쓸 수 있는 문자만(RFC 3986). 공백·제어 문자·`#`·`\`·인코딩 안 된 비ASCII는 통과하지 못한다. */
const SAFE_PATH = /^\/[A-Za-z0-9\-._~!$&'()*+,;=:@%/?]*$/;
/** `.`·`..`(인코딩한 `%2e` 포함): 웹 주소 해석이 탭 밖으로 올라갈 수 있다. */
const DOT_SEGMENT = /^(?:\.|%2e){1,2}$/i;

/**
 * 경로가 어느 웹 탭 아래인지. 웹이 `nav.open`에서 거부하는 경로(스킴, `//`, `\`, `#`, 공백·제어 문자, 512자 초과, 탭 밖)와
 * 점 세그먼트는 `null`이다. 웹도 다시 검사하지만 앱은 잘못된 경로를 보내지 않는다.
 */
export function webTabOf(path: string): WebTab | null {
  if (path.length > MAX_PATH_LENGTH || !SAFE_PATH.test(path) || path.startsWith('//')) return null;
  const [pathname = ''] = path.split('?');
  if (pathname.split('/').some((segment) => DOT_SEGMENT.test(segment))) return null;
  const tabs = Object.keys(WEB_TAB_ROOTS) as WebTab[];
  return tabs.find((tab) => pathname === WEB_TAB_ROOTS[tab] || pathname.startsWith(`${WEB_TAB_ROOTS[tab]}/`)) ?? null;
}

/**
 * 웹이 보낸 `nav.openTab`의 경로: `webTabOf`(앱의 `nav.open` 경로 검사)를 통과하고 그 탭 아래일 때만 그 경로, 아니면 `null`.
 * 경로는 로그에 남기지 않는다.
 */
export function tabPathOf(tab: WebTab, path: string): WebPath | null {
  return webTabOf(path) === tab ? (path as WebPath) : null;
}

/** 알림 id·공지 id 모양(웹 `ITEM_ID_PATTERN`과 같다): 영문·숫자·`_`·`-` 64자 이하. 경로 구분자·인코딩 문자가 들어갈 수 없다. */
const ITEM_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** 푸시 `data`(2026-12-20 서버 계약). 이 두 키 말고는 읽지 않는다. `notificationId`는 형식만 검사한다(앱은 읽음 처리 API를 부르지 않는다). */
const pushDataSchema = z.object({ notificationId: z.string().regex(ITEM_ID).optional(), path: z.string() });

/**
 * 푸시를 눌렀을 때 열 웹 경로. 웹 경로 검사(`webTabOf`, `nav.open`과 같은 검사)를 통과하고 푸시 허용 목록(알림함, 공지 목록, 공지 상세)일 때만
 * 그 경로, 아니면 `null`(평소 시작 화면 = 로그인 뒤 홈). 거래·정산 건은 경로에 거래 번호를 싣지 않고 알림함을 가리킨다.
 */
export function pushPathOf(data: unknown): WebPath | null {
  const parsed = pushDataSchema.safeParse(data);
  if (!parsed.success) return null;
  const { path } = parsed.data;
  if (webTabOf(path) !== 'menu') return null;
  const noticePrefix = WEB_PATHS.notice('');
  const allowed =
    path === WEB_PATHS.notifications ||
    path === WEB_PATHS.notices ||
    (path.startsWith(noticePrefix) && ITEM_ID.test(path.slice(noticePrefix.length)));
  return allowed ? (path as WebPath) : null;
}
