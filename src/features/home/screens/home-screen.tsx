import { useTranslation } from '@/shared/i18n';
import { useWindowLayout } from '@/shared/theme';
import { AppHeader } from '@/shared/ui/app-header';
import { icons } from '@/shared/ui/icons';
import { TabScreen } from '@/shared/ui/tab-screen';

import { HomeColumns } from '../components/home-columns';
import { LegalFooter } from '../components/legal-footer';
import { NoticeCard } from '../components/notice-card';
import { PaymentMethodsCard } from '../components/payment-methods-card';
import { PrepayBanner } from '../components/prepay-banner';
import { ShortcutsCard } from '../components/shortcuts-card';
import { StoreInfoCard } from '../components/store-info-card';
import { SummaryHero } from '../components/summary-hero';
import { SummaryStatus } from '../components/summary-status';
import { SummaryTiles } from '../components/summary-tiles';
import { SupportCard } from '../components/support-card';
import { TodoCard } from '../components/todo-card';
import { WeekCard } from '../components/week-card';
import { useHomeScreen } from '../hooks/use-home-screen';

/**
 * 홈 화면(대시보드: 읽기 전용 한눈 보기 + 할 일·바로가기, Shopify·Stripe·Square·토스페이먼츠 상점관리자 홈과 같은 구성).
 * 모든 계정 유형이 같은 틀이고 문구·데이터만 다르다(`homeScopeOf`). `canvas` 배경 위에 흰 카드를 쌓는다. 순서:
 * 상단 이름표 + 알림 → [오늘 매출(대표) → 입금 예정·이번 달 타일 → 확인할 일(있을 때만) → 바로가기 → 선지급 배너]
 * → [최근 7일 막대 → 결제수단별 매출 → 내 가맹점 → 공지/혜택 → 고객센터] → 약관·버전.
 * 넓은 창은 앞 묶음을 왼쪽 칸, 뒤 묶음을 오른쪽 칸에 둔다(`HomeColumns`, 칸 수 `dashboardColumns`). 서버가 보내지 않은 선택 블록은 그리지 않는다.
 * 수치는 `GET /api/home/summary`에서 가져오며, 동작은 `useHomeScreen`에 있다.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const home = useHomeScreen();
  const { summary } = home;
  const { dashboardColumns } = useWindowLayout();
  const contentWidth = dashboardColumns > 1 ? 'dashboard' : 'form';

  return (
    <TabScreen
      canvas
      contentWidth={contentWidth}
      header={
        <AppHeader
          title={home.header.title}
          subtitle={home.header.subtitle}
          contentWidth={contentWidth}
          actions={[{ icon: icons.notifications, label: t('home.notifications'), testID: 'home-notifications', onPress: home.openNotices }]}
        />
      }>
      <HomeColumns
        columns={dashboardColumns}
        start={
          summary ? (
            <>
              <SummaryHero
                summary={summary}
                updatedAt={home.updatedAt}
                refreshing={home.refreshing}
                onRefresh={home.refresh}
                onOpen={home.openTodaySales}
              />
              <SummaryTiles summary={summary} onDeposit={home.openDeposits} onMonth={home.openMonthSales} />
              {home.todos.length > 0 ? <TodoCard items={home.todos} /> : null}
              <ShortcutsCard items={home.shortcuts} />
              <PrepayBanner />
            </>
          ) : (
            <SummaryStatus failed={home.failed} onRetry={home.retry} />
          )
        }
        end={
          <>
            {summary?.weeklySales?.length ? <WeekCard days={summary.weeklySales} /> : null}
            {summary?.paymentMethodSales?.length ? <PaymentMethodsCard methods={summary.paymentMethodSales} /> : null}
            {summary?.store ? <StoreInfoCard store={summary.store} onMore={home.openMerchantInfo} /> : null}
            <NoticeCard latestNotice={summary?.latestNotice} />
            <SupportCard />
          </>
        }
      />
      <LegalFooter />
    </TabScreen>
  );
}
