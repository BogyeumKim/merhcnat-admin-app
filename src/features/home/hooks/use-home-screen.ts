import { useEffect, useState } from 'react';

import { useCapabilities } from '@/features/auth';
import { openWebTabFromHome, WEB_PATHS } from '@/features/web-tabs';
import { presentationOf } from '@/shared/api/error-presentation';
import { asApiError } from '@/shared/api/errors';
import { useNotificationsOpen } from '@/shared/api/launch-features';
import { useCurrentLanguage, useTranslation } from '@/shared/i18n';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { useAmountsHidden, useSetAmountsHidden } from '@/shared/model/hide-amounts-store';
import { showErrorToast } from '@/shared/ui/toast';

import { useHomeCharts } from './use-home-charts';
import type { AmountView } from '../components/amount-card';
import type { Amount } from '../components/amount-text';
import type { Delta } from '../components/delta-pill';
import type { NoticeRowView } from '../components/notices-card';
import type { QuickMenuItem } from '../components/quick-menu-card';
import type { HeroView } from '../components/summary-hero';
import type { TodoItem } from '../components/todo-card';
import { formatAmount, formatClock, formatMonthDay, todayIsoDate } from '../model/format';
import { homeScopeOf } from '../model/home-scope';
import { compareSales } from '../model/sales-math';
import { nextDepositOf, settlementPending } from '../model/schemas';
import { useHomeSummaryData } from '../queries/use-home-summary-data';
import { useUnreadCountData } from '../queries/use-unread-count-data';

/** 차트가 처음 나타나는 움직임(280ms)이 끝난 뒤. 이후 카드가 다시 그려져도(접기·펴기) 되풀이하지 않는다. */
const REVEAL_MS = 400;

/**
 * 홈 화면의 동작: 수치 조회 상태, 새로고침(↻·당겨서 새로고침, 캐시가 있는 실패는 토스트), 금액 숨기기, 이동.
 * 화면(`home-screen.tsx`)은 렌더링만 한다.
 */
export function useHomeScreen() {
  const { t } = useTranslation();
  const language = useCurrentLanguage();
  const { data: summary, isError, isRefetching, dataUpdatedAt, errorUpdatedAt, refetch } = useHomeSummaryData();
  const notificationsOpen = useNotificationsOpen();
  const { data: unreadCount = 0, refetch: refetchUnread } = useUnreadCountData({ enabled: notificationsOpen });
  // 새로고침 연타 잠금. `isRefetching`은 다시 렌더링된 뒤에야 바뀌고, `refetch()`는 기본값(`cancelRefetch: true`)이
  // 진행 중 요청을 취소하고 새로 보내므로 두 번째 탭이 요청을 또 만든다.
  const runOnce = useRunOnce();
  // 당겨서 새로고침의 표시(`RefreshControl refreshing`). ↻ 버튼으로 시작한 새로고침에는 위쪽 스피너를 띄우지 않는다.
  const [pulling, setPulling] = useState(false);
  const scope = homeScopeOf(useCapabilities());
  const amountsHidden = useAmountsHidden();
  const setAmountsHidden = useSetAmountsHidden();
  const [revealed, setRevealed] = useState(false);

  const refresh = () =>
    runOnce((done) => {
      if (notificationsOpen) void refetchUnread();
      void refetch()
        .then((result) => {
          // 캐시가 없는 실패는 화면 자리표시("-", "불러오지 못했어요")가 지속 표시한다. 캐시가 있는 새로고침 실패만 일시 알림으로 알린다.
          if (!result.isError || result.data === undefined) return;
          const error = asApiError(result.error);
          if (presentationOf(error.code) === 'toast') showErrorToast({ id: `error:${error.code}`, title: t(`errors.${error.code}`) });
        })
        .finally(() => {
          done();
          // 진행 중인 ↻ 새로고침 도중 당겨도 그 요청이 끝날 때 스피너를 내린다.
          setPulling(false);
        });
    });

  // 보여줄 캐시도 없이 실패했다(첫 로딩 실패): 카드는 그대로 두고 값만 "-"다.
  const failed = isError && summary === undefined;
  const ready = summary !== undefined || failed;
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setRevealed(true), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [ready]);
  // 날짜 기준(입금 "오늘", 이번 달 1일): 수치를 가져온 시각, 첫 로딩 실패면 실패 시각. 렌더 중 시계를 읽지 않는다(`styling.md`).
  const asOf = dataUpdatedAt || errorUpdatedAt;
  const today = todayIsoDate(new Date(asOf));

  /** 금액 한 칸: 못 불러옴 "-", 숨김 "••••••", 아니면 "1,250,000원". */
  const amount = (value: number | null | undefined): Amount => {
    if (value == null) return { shown: '-', spoken: t('home.notLoadedA11y') };
    // 빼기 기호는 통화 기호 앞에 온다(en: -₩14,294, 웹과 같음).
    const shown = `${value < 0 ? '-' : ''}${t('home.amount', { amount: formatAmount(Math.abs(value)) })}`;
    // 숨김: 실제 금액 글자의 자리(높이·줄 수)를 그대로 잡아 둔다. "원"(한글 대체 글꼴)이 빠지면 줄 높이가 달라 카드가 움직였다.
    if (amountsHidden) return { shown: t('home.hiddenAmount'), spoken: t('home.hiddenAmountA11y'), reserve: shown };
    return { shown, spoken: shown };
  };

  // 상단 이름표: 단일 가맹점은 상호만, 여러 가맹점은 "전체 가맹점" + 수(서버가 보낸 경우, 범위 안내).
  // 누르면 웹 가맹점 정보: 단일은 그 가맹점 상세(MID를 모르면 첫 화면, 웹이 1곳이면 바로 상세), 여러 곳은 목록.
  const header =
    scope === 'all'
      ? {
          title: t('home.scopeAll'),
          subtitle: summary?.merchantCount != null ? t('home.merchantCount', { count: summary.merchantCount, formatted: formatAmount(summary.merchantCount) }) : undefined,
          // 받기 전에는 "가맹점 N곳" 줄 자리를 비워 둔다: 받은 뒤 두 줄이 되며 아래 카드가 밀리지 않게.
          reserveSubtitle: summary === undefined && !failed,
          onOpen: () => openWebTabFromHome(WEB_PATHS.merchantInfo),
        }
      : {
          title: summary?.storeName,
          subtitle: undefined,
          reserveSubtitle: false,
          onOpen: () => openWebTabFromHome(summary?.merchantId ? WEB_PATHS.merchantInfoDetail(summary.merchantId) : WEB_PATHS.merchantInfo),
        };

  // "공지" 두 행(카드사 무이자, 최근 공지): 로딩은 막대, 받지 못했으면 "-", 없으면 빈 문구(누를 수 없음). 행은 늘 두 개다.
  const notLoaded = { text: '-', spoken: t('home.notLoadedA11y') };
  const interestFreeCount = summary?.interestFreeCount;
  const interestFree: NoticeRowView = {
    label: t('home.noticeLabel.interestFree'),
    ...(interestFreeCount
      ? { text: t('home.interestFreeCards', { count: interestFreeCount }), onPress: () => openWebTabFromHome(WEB_PATHS.interestFree) }
      : interestFreeCount === 0
        ? { text: t('home.noticeEmpty.interestFree') }
        : summary || failed
          ? notLoaded
          : {}),
  };
  const notice = summary?.latestNotice;
  const latest: NoticeRowView = {
    label: t('home.noticeLabel.general'),
    ...(notice
      ? { text: notice.title, onPress: () => openWebTabFromHome(WEB_PATHS.notice(notice.id)) }
      : summary
        ? { text: t('home.noticeEmpty.general') }
        : failed
          ? notLoaded
          : {}),
  };

  // "어제 이 시간보다 +N원": 금액을 숨기면 차액만 "•••"로 가리고 늘었는지 줄었는지는 남긴다(웹 탭과 같은 규칙).
  const yesterday = summary?.yesterdaySalesToNow;
  const todayDiff: Delta | undefined =
    summary && yesterday != null
      ? (() => {
          const diff = summary.todaySales - yesterday;
          const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same';
          const shown = t(`home.todayDiff.${direction}`, { amount: amountsHidden ? t('home.hiddenPart') : formatAmount(Math.abs(diff)) });
          return { direction, shown, spoken: amountsHidden && direction !== 'same' ? t(`home.todayDiff.hiddenA11y.${direction}`) : shown };
        })()
      : failed
        ? { shown: t('home.todayDiff.unknown'), spoken: '' }
        : undefined;
  /** 건수 하나: 못 불러옴 "-", 아니면 "38건". 금액이 아니라 금액 숨기기를 따르지 않는다. */
  const count = (value: number | undefined) => {
    if (value === undefined) return { shown: '-', spoken: t('home.notLoadedA11y') };
    const shown = t('home.salesCount', { formatted: formatAmount(value) });
    return { shown, spoken: shown };
  };
  const payments = count(summary?.approvalCount);
  const cancellations = count(summary?.cancellationCount);
  const hero: HeroView = {
    label: t('home.todaySales'),
    ...amount(summary?.todaySales),
    delta: todayDiff,
    counts: {
      shown: t('home.salesCounts', { payments: payments.shown, cancellations: cancellations.shown }),
      spoken: t('home.salesCounts', { payments: payments.spoken, cancellations: cancellations.spoken }),
    },
  };

  // 다음 입금: 어제 거래가 아직 정산되지 않았으면 "정산 준비 중이에요", 오늘이면 "오늘 입금 예정", 아니면 "다음 입금 12월 8일". 예정이 없으면 "예정 없음", 조회하지 못했으면 "-".
  const deposit = summary && nextDepositOf(summary);
  const noAmount = summary && settlementPending(summary) ? t('home.settlementPending') : deposit === null ? t('home.noDeposit') : null;
  const settlement: AmountView =
    noAmount !== null
      ? { label: t('home.nextDeposit'), shown: noAmount, spoken: noAmount }
      : {
          label: !deposit
            ? t('home.nextDeposit')
            : deposit.date === today
              ? t('home.depositToday')
              : t('home.nextDepositOn', { date: formatMonthDay(deposit.date, language) }),
          ...amount(deposit?.amount),
          // 정산 금액에는 지급보류가 빠져 있지 않다(서버 계약): 보류가 있으면 실제 입금액이 다를 수 있다고 알린다.
          ...(deposit && summary?.payoutHoldCount ? { delta: { shown: t('home.depositHoldNote'), spoken: t('home.depositHoldNote') } } : {}),
        };

  // 이번 달 매출 + 지난달 같은 날까지와의 비교(비교 값이 없으면 "12월 1일부터 오늘까지").
  const monthDelta = (current: number, previous: number | null | undefined): Delta => {
    const compare = compareSales(current, previous);
    if (!compare) {
      const shown = t('home.monthSince', { date: formatMonthDay(`${today.slice(0, 8)}01`, language) });
      return { shown, spoken: shown };
    }
    const { direction } = compare;
    const shown = t(`home.monthCompare.${direction}`, { percent: amountsHidden ? t('home.hiddenPart') : t('home.percent', { percent: compare.percent }) });
    return { direction, shown, spoken: amountsHidden && direction !== 'same' ? t(`home.monthCompare.hiddenA11y.${direction}`) : shown };
  };
  const month: AmountView = {
    label: t('home.monthSales'),
    ...amount(summary?.monthSales),
    delta: summary ? monthDelta(summary.monthSales, summary.lastMonthSalesToDate) : { shown: t('home.monthCompare.unknown'), spoken: '' },
  };

  const charts = useHomeCharts({ summary, today, hidden: amountsHidden, amount });

  // 바로가기: 모든 계정이 쓸 수 있는 웹 화면만(결제 요청·현금영수증·선지급은 일부 계정만 써서 넣지 않는다, 2026-12-22 사용자 결정). 그림은 웹 메뉴와 같다(`colorIcons`).
  const quickMenu: QuickMenuItem[] = (
    [
      { key: 'transactions', icon: 'transactions', path: WEB_PATHS.transactions },
      { key: 'settlementCalendar', icon: 'settlementCalendar', path: WEB_PATHS.settlementHistory },
      { key: 'salesReport', icon: 'salesReport', path: WEB_PATHS.salesReport },
      { key: 'depositReport', icon: 'depositReport', path: WEB_PATHS.depositReport },
      { key: 'vatReport', icon: 'vatReport', path: WEB_PATHS.vatReport },
      { key: 'failedTransactions', icon: 'paymentFailed', path: WEB_PATHS.failedTransactions },
      { key: 'merchantInfo', icon: 'store', path: WEB_PATHS.merchantInfo },
      { key: 'faq', icon: 'faq', path: WEB_PATHS.faq },
    ] as const
  ).map(({ path, ...item }) => ({ ...item, label: t(`home.quick.${item.key}`), onPress: () => openWebTabFromHome(path) }));

  // "확인할 일": 0이 아닌 항목과 가맹점 상태 이상만. 첫 로딩 실패면 비운다(카드는 `todoNotice` 한 줄).
  const todos: TodoItem[] = failed
    ? []
    : (
        [
          {
            key: 'failed',
            icon: 'paymentFailed',
            label: t('home.todoFailed'),
            count: summary?.failedCount ?? 0,
            onPress: () => openWebTabFromHome(WEB_PATHS.todayFailed),
          },
          {
            key: 'payout-holds',
            icon: 'payoutHold',
            label: t('home.todoPayoutHolds'),
            count: summary?.payoutHoldCount ?? 0,
            onPress: () => openWebTabFromHome(WEB_PATHS.payoutHolds),
          },
          ...(summary?.store?.normal === false
            ? [
                {
                  key: 'store-status',
                  icon: 'store',
                  label: t('home.todoStoreCheck'),
                  onPress: () => openWebTabFromHome(WEB_PATHS.merchantInfo),
                } satisfies TodoItem,
              ]
            : []),
        ] satisfies TodoItem[]
      ).filter((item) => item.count === undefined || item.count > 0);
  // 건수를 하나라도 받지 못하면 "확인할 일이 없어요"라고 말하지 않는다(모르는 값을 0으로 단정하지 않음).
  const countsUnknown = summary?.failedCount == null || summary.payoutHoldCount == null;
  const todoNotice = countsUnknown ? t('home.todoLoadFailed') : undefined;

  return {
    header,
    /** 요약을 받았거나 첫 로딩이 실패했다: 실제 카드(실패면 "-")를 그린다. 아니면 스켈레톤. */
    ready,
    /** 차트가 처음 나타나는 움직임을 보일지(첫 표시 뒤 false). */
    animate: !revealed,
    ...charts,
    quickMenu,
    hero,
    settlement,
    month,
    todos,
    todoNotice,
    notices: { interestFree, latest },
    /** 대표 카드 제목 옆 상태 글자: "14:40 기준" 또는 "불러오지 못했어요"(같은 자리, 배치 그대로). */
    status: failed ? t('home.loadFailedShort') : t('home.asOf', { time: formatClock(dataUpdatedAt) }),
    /** ↻가 도는 동안(새로고침 진행 중). */
    refreshing: isRefetching,
    /** 당겨서 새로고침 스피너. */
    pulling,
    refresh,
    pullToRefresh: () => {
      setPulling(true);
      refresh();
    },
    amountsHidden,
    toggleAmounts: () => setAmountsHidden(!amountsHidden),
    // 홈 카드 → 웹 탭의 화면(`nav.open`, 경로는 `WEB_PATHS` 한 곳).
    openTodaySales: () => openWebTabFromHome(WEB_PATHS.todaySales),
    openSettlementHistory: () => openWebTabFromHome(WEB_PATHS.settlementHistory),
    openSalesReport: () => openWebTabFromHome(WEB_PATHS.monthSalesReport),
    /** 종 버튼 → 알림함(알림을 열지 않았으면 없음. 웹 전체메뉴 탭, 2026-12-06 사용자 결정: 공지가 아니라 받은 알림 목록). */
    openNotifications: notificationsOpen ? () => openWebTabFromHome(WEB_PATHS.notifications) : undefined,
    /** 읽지 않은 알림이 있으면 종 위 빨간 점. 스크린 리더는 "알림, 읽지 않은 알림 N개". */
    unread: unreadCount > 0,
    notificationsLabel:
      unreadCount > 0 ? t('home.notificationsUnread', { count: unreadCount }) : t('home.notifications'),
  };
}
