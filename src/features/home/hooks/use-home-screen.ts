import { router } from 'expo-router';

import { useCapabilities } from '@/features/auth';
import { openMenuItem } from '@/features/menu';
import { openWebTab, WEB_PATHS } from '@/features/web-tabs';
import { presentationOf } from '@/shared/api/error-presentation';
import { asApiError } from '@/shared/api/errors';
import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { icons } from '@/shared/ui/icons';
import { showErrorToast } from '@/shared/ui/toast';

import { HOME_DUMMY } from '../api/home-api';
import type { QuickAction } from '../components/quick-actions-card';
import type { TodoItem } from '../components/todo-card';
import type { DashboardPreview } from '../model/dashboard-preview';
import { formatAmount, todayIsoDate } from '../model/format';
import { dummyDashboardPreview } from '../model/home-dummy';
import { homeScopeOf } from '../model/home-scope';
import { businessDaysOfWeek } from '../model/iso-date';
import { awaitsFirstSale, emptyWeek } from '../model/sales-math';
import { nextVatDeadline } from '../model/vat-deadline';
import { useHomeSummaryData } from '../queries/use-home-summary-data';

/**
 * 홈 화면의 동작: 수치 조회 상태, 새로고침(실패 시 캐시는 유지하고 토스트로 알림), 이동.
 * 화면(`home-screen.tsx`)은 렌더링만 한다.
 */
/** 릴리스 빌드의 서버 계약 전 카드: 값 없음. 정산 카드는 이번 주 다섯 행을 금액 없이 그린다(빈 상태도 같은 틀). */
function emptyPreview(asOf: number): DashboardPreview {
  return { payoutHoldCount: 0, settlementWeek: businessDaysOfWeek(asOf).map((date) => ({ date, amount: null, paid: false })), salesReport: null };
}

export function useHomeScreen() {
  const { t } = useTranslation();
  const { data: summary, isError, isRefetching, dataUpdatedAt, refetch } = useHomeSummaryData();
  // 새로고침·다시 시도 연타 잠금. `isRefetching`은 다시 렌더링된 뒤에야 바뀌고, `refetch()`는 기본값(`cancelRefetch: true`)이
  // 진행 중 요청을 취소하고 새로 보내므로 두 번째 탭이 요청을 또 만든다.
  const runOnce = useRunOnce();
  const scope = homeScopeOf(useCapabilities());

  const refresh = () =>
    runOnce((done) => {
      void refetch()
        .then((result) => {
          // 처음 불러오기 실패는 `SummaryStatus`가 지속 표시한다. 캐시가 있는 상태의 새로고침 실패만 일시 알림으로 알린다.
          if (!result.isError || result.data === undefined) return;
          const error = asApiError(result.error);
          if (presentationOf(error.code) === 'toast') showErrorToast({ id: `error:${error.code}`, title: t(`errors.${error.code}`) });
        })
        .finally(done);
    });

  // 상단 이름표: 단일 가맹점은 상호만, 여러 가맹점은 "전체 가맹점" + 수(서버가 보낸 경우, 범위 안내). 누를 수 없는 글자다.
  // 내부 가맹점 아이디는 사장님에게 의미가 없어 보이지 않는다(2026-12-01).
  const header =
    scope === 'all'
      ? {
          title: t('home.scopeAll'),
          subtitle: summary?.merchantCount != null ? t('home.merchantCount', { count: formatAmount(summary.merchantCount) }) : undefined,
        }
      : { title: summary?.storeName, subtitle: undefined };

  // 서버 계약 전 카드의 값(정산 달력·미입금/지급보류·매출 리포트). 개발 빌드는 홈 더미 한 벌, 릴리스는 빈 값(카드는 빈 상태). 서버 값으로 바꿀 곳은 여기 한 곳이다.
  // 날짜 기준은 수치를 가져온 시각(`dataUpdatedAt`): 이 카드들은 요약을 받은 뒤에만 그리고, 언어를 바꿔 키가 바뀌면 새 요약을 받을 때까지 로딩 카드라 0(1970년)이 쓰이지 않는다.
  const preview = HOME_DUMMY ? dummyDashboardPreview(dataUpdatedAt) : emptyPreview(dataUpdatedAt);

  // 배지 색조(범주): 결제·취소 요청은 violet, 선지급·정산 indigo, 현금영수증·세금 teal, 실패·지급보류 danger(`colors.ts` 범주 색).
  // "확인할 일": 0이 아닌 항목만. 모두 0이거나 서버가 보내지 않으면 빈 목록(카드는 빈 상태 문구).
  const todos = (
    [
    {
      key: 'failed',
      icon: icons.paymentFailed,
      category: 'danger',
      label: t('home.todoFailed'),
      count: summary?.failedCount ?? 0,
      onPress: () => openWebTab(WEB_PATHS.todayFailed),
    },
    {
      key: 'cancel-requests',
      icon: icons.cancelRequest,
      category: 'violet',
      label: t('home.todoCancelRequests'),
      count: summary?.pendingCancelRequestCount ?? 0,
      onPress: () => openWebTab(WEB_PATHS.cancelRequests),
    },
    {
      key: 'payout-holds',
      icon: icons.payoutHold,
      category: 'danger',
      label: t('home.todoPayoutHolds'),
      count: preview.payoutHoldCount,
      onPress: () => openWebTab(WEB_PATHS.payoutHolds),
    },
    ] satisfies TodoItem[]
  ).filter((item) => item.count > 0);

  const firstSale = summary !== undefined && awaitsFirstSale(summary);

  // 결제 요청은 자주 쓰는 기능 칸과 첫 결제 안내 카드가 같은 동작을 쓴다.
  const openPaymentRequests = () => openWebTab(WEB_PATHS.paymentRequests);

  // 자주 쓰는 기능: 모든 계정에 같은 두 개(쓸 수 없는 메뉴는 웹이 배지·이유 시트로 알린다). 거래내역·정산내역은 하단 탭과 겹쳐 두지 않는다.
  const quickActions: QuickAction[] = [
    { key: 'payment-request', icon: icons.paymentRequest, category: 'violet', label: t('home.quickPaymentRequest'), onPress: openPaymentRequests },
    {
      key: 'cash-receipts',
      icon: icons.cashReceipt,
      category: 'teal',
      label: t('home.quickCashReceipts'),
      onPress: () => openWebTab(WEB_PATHS.cashReceipts),
    },
  ];

  return {
    summary,
    header,
    todos,
    quickActions,
    /** 아직 받은 결제가 없다: 7일 카드(빈 상태)에 더해 첫 결제 안내 카드(다음 행동)를 보인다. */
    firstSale,
    /** 최근 7일 막대에 쓸 날들. 서버가 보내지 않으면 기준 시각으로 끝나는 0원 7일(빈 틀, 카드가 빈 상태 문구를 보인다). */
    weekDays: summary?.weeklySales?.length ? summary.weeklySales : emptyWeek(dataUpdatedAt),
    openPaymentRequests,
    /** 이번 주 월–금 입금(정산 달력 미니뷰, 더미). */
    settlementWeek: preview.settlementWeek,
    /** 매출 리포트 미리보기(더미). */
    salesReport: preview.salesReport,
    /** 다음 부가세 확정신고 기한(개인 일반과세자 가정, `model/vat-deadline.ts`). */
    vatDeadline: nextVatDeadline(dataUpdatedAt),
    /** 기기 시간대 기준 오늘(ISO 날짜, 수치를 가져온 시각 기준). 입금 타일의 오늘/다음 입금과 정산 행의 지난 입금·오늘·예정을 가르는 단 하나의 기준 날짜다. */
    today: todayIsoDate(new Date(dataUpdatedAt)),
    /** 보여줄 캐시도 없이 실패했다(첫 로딩 실패). 로딩 중과 구분해 "다시 시도"를 보여준다. */
    failed: isError && summary === undefined,
    refreshing: isRefetching,
    updatedAt: dataUpdatedAt,
    refresh,
    retry: () => runOnce((done) => void refetch().finally(done)),
    // 홈 카드 → 웹 탭의 화면(`nav.open`, 경로는 `WEB_PATHS` 한 곳). 이번 달 매출은 합의한 웹 경로가 없어 거래 탭만 연다.
    openTodaySales: () => openWebTab(WEB_PATHS.todaySales),
    openMonthSales: () => navigateOnce(() => router.navigate('/transactions')),
    // 입금 예정 → 정산 탭(합의한 세부 웹 경로가 없어 탭 루트만 연다).
    openDeposits: () => navigateOnce(() => router.navigate('/settlement')),
    openMerchantInfo: () => openWebTab(WEB_PATHS.merchantInfo),
    openSettlementCalendar: () => openWebTab(WEB_PATHS.settlementCalendar),
    openSalesReport: () => openWebTab(WEB_PATHS.salesReport),
    openNotices: () => openMenuItem('notices'),
  };
}
