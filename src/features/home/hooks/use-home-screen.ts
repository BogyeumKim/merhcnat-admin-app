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

import type { Shortcut } from '../components/shortcuts-card';
import type { TodoItem } from '../components/todo-card';
import { formatAmount } from '../model/format';
import { homeScopeOf } from '../model/home-scope';
import { useHomeSummaryData } from '../queries/use-home-summary-data';

/**
 * 홈 화면의 동작: 수치 조회 상태, 새로고침(실패 시 캐시는 유지하고 토스트로 알림), 이동.
 * 화면(`home-screen.tsx`)은 렌더링만 한다.
 */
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

  // 상단 이름표: 단일 가맹점은 상호 + 아이디, 여러 가맹점은 "전체 가맹점" + 수(서버가 보낸 경우). 누를 수 없는 글자다.
  const header =
    scope === 'all'
      ? {
          title: t('home.scopeAll'),
          subtitle: summary?.merchantCount != null ? t('home.merchantCount', { count: formatAmount(summary.merchantCount) }) : undefined,
        }
      : { title: summary?.storeName, subtitle: summary?.merchantId ?? undefined };

  // "확인할 일": 0이 아닌 항목만. 모두 0이거나 서버가 보내지 않으면 빈 목록(카드 숨김).
  const todos: TodoItem[] = [
    {
      key: 'failed',
      icon: icons.paymentFailed,
      tone: 'danger' as const,
      label: t('home.todoFailed'),
      count: summary?.failedCount ?? 0,
      onPress: () => openWebTab(WEB_PATHS.todayFailed),
    },
    {
      key: 'cancel-requests',
      icon: icons.cancelRequest,
      tone: 'neutral' as const,
      label: t('home.todoCancelRequests'),
      count: summary?.pendingCancelRequestCount ?? 0,
      onPress: () => openWebTab(WEB_PATHS.cancelRequests),
    },
  ].filter((item) => item.count > 0);

  // 바로가기: 모든 계정에 같은 네 개(쓸 수 없는 메뉴는 웹이 배지·이유 시트로 알린다).
  const shortcuts: Shortcut[] = [
    { key: 'payment-request', icon: icons.paymentRequest, label: t('home.shortcutPaymentRequest'), onPress: () => openWebTab(WEB_PATHS.paymentRequests) },
    { key: 'transactions', icon: icons.transactionHistory, label: t('home.shortcutTransactions'), onPress: () => openWebTab(WEB_PATHS.transactions) },
    { key: 'settlements', icon: icons.settlementHistory, label: t('home.shortcutSettlements'), onPress: () => openWebTab(WEB_PATHS.settlementHistory) },
    { key: 'cash-receipts', icon: icons.cashReceipt, label: t('home.shortcutCashReceipts'), onPress: () => openWebTab(WEB_PATHS.cashReceipts) },
  ];

  return {
    summary,
    header,
    todos,
    shortcuts,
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
    openNotices: () => openMenuItem('notices'),
  };
}
