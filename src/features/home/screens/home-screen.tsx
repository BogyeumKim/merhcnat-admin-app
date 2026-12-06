import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '@/shared/i18n';
import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { useTabBarInset } from '@/shared/lib/use-tab-bar-inset';
import { CONTENT_WIDTHS, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';

import { FirstSaleCard } from '../components/first-sale-card';
import { HomeColumns } from '../components/home-columns';
import { HomeHeader } from '../components/home-header';
import { HomeSkeletonCard } from '../components/home-skeleton';
import { LegalFooter } from '../components/legal-footer';
import { NoticeCard } from '../components/notice-card';
import { PaymentMethodsCard } from '../components/payment-methods-card';
import { PrepayBanner } from '../components/prepay-banner';
import { QuickActionsCard } from '../components/quick-actions-card';
import { SalesReportCard } from '../components/sales-report-card';
import { SettlementWeekCard } from '../components/settlement-week-card';
import { StoreInfoCard } from '../components/store-info-card';
import { SummaryHero } from '../components/summary-hero';
import { SummaryStatus } from '../components/summary-status';
import { SummaryTiles } from '../components/summary-tiles';
import { SupportCard } from '../components/support-card';
import { TodoCard } from '../components/todo-card';
import { VatDeadlineCard } from '../components/vat-deadline-card';
import { WeekCard } from '../components/week-card';
import { useHomeScreen } from '../hooks/use-home-screen';
import { HOME_PANE_FLEX, type HomeCardId } from '../model/home-layout';

/**
 * 홈 화면(판매자 대시보드, 2026-12-03 표준안). RN View/Text로 직접 그린다.
 * 모든 계정 유형이 같은 틀이고 문구·데이터만 다르다(`homeScopeOf`). `canvas` 배경 위에 카드를 쌓는다.
 *
 * 배치는 `model/home-layout.ts`의 `HOME_CARDS` 한 표가 정한다(창 크기 분기 없음): 한 칸이면 표 순서(정보 우선순위),
 * 두 칸(넓은 창 ≥ 600, 폭 비율 medium 1:1 · expanded 2:1 = `HOME_PANE_FLEX`)이면 넓은 칸에 매출·차트(오늘 매출 → 요약 타일 → 최근 7일 → 결제수단별 → 매출 리포트 → 내 가맹점),
 * 좁은 칸에 짧은 카드(확인할 일 → 첫 결제 → 이번 주 정산 → 자주 쓰는 기능 → 선지급 → 부가세 → 공지 → 고객센터 → 약관).
 * 요약을 받은 뒤에는 값이 있든 없든 모든 카드를 같은 자리에 그리고 빈 상태를 보인다(모든 계정 같은 틀). 첫 결제 안내만 결제가 없을 때의 다음 행동 카드다.
 * 요약 전 로딩 중에는 요약에 기대는 카드 자리마다 정적 스켈레톤(`HomeSkeletonCard`, 같은 칸·비슷한 높이)을 둬 빈 상태가 깜박이지 않고 받은 뒤 화면이 크게 뛰지 않는다.
 * 첫 불러오기가 실패하면 대표 카드 자리에 `SummaryStatus`(다시 시도)만 둔다.
 *
 * 스크롤 뷰가 화면의 첫 자식 사슬이다(`collapsable={false}` 래퍼 → `ScrollView`): `NativeTabs`가 이 스크롤 뷰로 탭 다시 누르기(맨 위로),
 * iOS 자동 인셋, 스크롤 시 탭 바 최소화를 붙인다. 래퍼가 위 여백(`useScreenTopInset`)과 좌우 safe area를 가진다.
 * 상태 표시줄 영역은 스크롤 뷰 뒤(위)의 보호 막이 페이지 배경색으로 덮는다(edge-to-edge 표준).
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const home = useHomeScreen();
  const { summary } = home;
  const { dashboardColumns, widthClass } = useWindowLayout();
  const colors = useNativeColors();
  const insets = useSafeAreaInsets();
  const topInset = useScreenTopInset();
  const tabBarInset = useTabBarInset();
  const maxWidth = CONTENT_WIDTHS[dashboardColumns > 1 ? 'dashboard' : 'form'];
  // 요약에 기대는 카드: 받은 뒤 실제 카드, 로딩 중 스켈레톤(로딩 문구는 대표 카드 스켈레톤 한 곳만 읽는다), 첫 실패면 비움.
  const loaded = (id: HomeCardId, node: ReactNode) => (summary ? node : home.failed ? null : <HomeSkeletonCard id={id} />);

  return (
    <View
      collapsable={false}
      style={{
        flex: 1,
        backgroundColor: colors.canvas,
        paddingTop: topInset,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}>
      {/* 아래 여백: iOS는 `automatic`이 탭 바만큼 인셋(`tabBarInset` 0), Android는 탭 바 + 내비게이션 인셋(react-native-screens#4664 우회). */}
      <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: tabBarInset }}>
        <View style={{ width: '100%', maxWidth, alignSelf: 'center' }}>
          <HomeHeader
            title={home.header.title}
            subtitle={home.header.subtitle}
            notificationsLabel={t('home.notifications')}
            onNotifications={home.openNotices}
          />
          <View style={{ paddingTop: spacing.md, paddingHorizontal: spacing.md }}>
            <HomeColumns
              columns={dashboardColumns}
              paneFlex={HOME_PANE_FLEX[widthClass]}
              cards={{
                hero: summary ? (
                  <SummaryHero
                    summary={summary}
                    updatedAt={home.updatedAt}
                    refreshing={home.refreshing}
                    onRefresh={home.refresh}
                    onOpen={home.openTodaySales}
                  />
                ) : home.failed ? (
                  <SummaryStatus onRetry={home.retry} />
                ) : (
                  <HomeSkeletonCard id="hero" label={t('home.loading')} />
                ),
                todo: loaded('todo', <TodoCard items={home.todos} />),
                firstSale: home.firstSale ? <FirstSaleCard onRequestPayment={home.openPaymentRequests} /> : null,
                tiles: loaded(
                  'tiles',
                  summary ? <SummaryTiles summary={summary} today={home.today} onDeposit={home.openDeposits} onMonth={home.openMonthSales} /> : null,
                ),
                settlement: loaded(
                  'settlement',
                  <SettlementWeekCard days={home.settlementWeek} today={home.today} onOpenCalendar={home.openSettlementCalendar} />,
                ),
                quickActions: loaded('quickActions', <QuickActionsCard items={home.quickActions} />),
                week: loaded('week', <WeekCard days={home.weekDays} asOf={home.updatedAt} />),
                methods: loaded('methods', <PaymentMethodsCard methods={summary?.paymentMethodSales} />),
                report: loaded('report', <SalesReportCard report={home.salesReport} onOpen={home.openSalesReport} />),
                store: loaded('store', <StoreInfoCard store={summary?.store} onMore={home.openMerchantInfo} />),
                prepay: <PrepayBanner />,
                vat: loaded('vat', <VatDeadlineCard deadline={home.vatDeadline} />),
                notice: loaded('notice', <NoticeCard latestNotice={summary?.latestNotice} />),
                support: <SupportCard />,
              }}
              footer={<LegalFooter />}
            />
          </View>
        </View>
      </ScrollView>
      {/*
        상태 표시줄 보호 막(Android edge-to-edge "system bar protection", M3 상단 영역의 불투명 surface): 위 여백과 같은 높이를
        페이지 배경색으로 덮어, 스크롤된 카드가 투명한 상태 표시줄의 시계·아이콘 아래로 비치지 않게 한다(펼친 Fold 실측: 래퍼 패딩만으로는
        카드가 상태 표시줄 영역에 그려졌다). 스크롤 뷰보다 뒤에 두어 위에 그려지고, 터치·스크린 리더에서는 빠진다.
        iOS도 같은 구조다(헤더 없는 화면이라 큰 제목 내비게이션 바의 스크롤 가장자리처럼 단색 띠).
      */}
      <View
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: topInset, backgroundColor: colors.canvas, pointerEvents: 'none' }}
      />
    </View>
  );
}
