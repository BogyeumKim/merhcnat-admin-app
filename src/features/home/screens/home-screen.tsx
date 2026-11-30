import { useTranslation } from '@/shared/i18n';
import { AppHeader } from '@/shared/ui/app-header';
import { icons } from '@/shared/ui/icons';
import { TabScreen } from '@/shared/ui/tab-screen';

import { FailedRow } from '../components/failed-row';
import { LegalFooter } from '../components/legal-footer';
import { NoticeCard } from '../components/notice-card';
import { PrepayBanner } from '../components/prepay-banner';
import { RecentCard } from '../components/recent-card';
import { StoreInfoCard } from '../components/store-info-card';
import { SummaryHero } from '../components/summary-hero';
import { SummaryStatus } from '../components/summary-status';
import { SummaryTiles } from '../components/summary-tiles';
import { SupportCard } from '../components/support-card';
import { WeekCard } from '../components/week-card';
import { useHomeScreen } from '../hooks/use-home-screen';

/**
 * 홈 화면(디자인 시안 `Home.dc`, 대시보드: 읽기 전용 한눈 보기). 모든 계정 유형이 같은 틀이고 문구·데이터만 다르다(`homeScopeOf`).
 * `canvas` 배경 위에 흰 카드를 쌓는다(웹 탭과 같은 여백·반경·글자 단계). 순서:
 * 상단 이름표 + 알림 → 오늘 매출(대표) → 입금 예정·이번 달 타일 → 결제 실패(있을 때만) → 선지급 배너(가능 계정만) → 최근 7일 막대 →
 * 최근 거래 → 내 가맹점 → 공지/혜택 → 고객센터 → 약관·버전. 서버가 보내지 않은 선택 블록은 그리지 않는다.
 * 수치는 `GET /api/home/summary`에서 가져오며, 동작은 `useHomeScreen`에 있다.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const home = useHomeScreen();
  const { summary } = home;

  return (
    <TabScreen
      canvas
      header={
        <AppHeader
          title={home.header.title}
          subtitle={home.header.subtitle}
          actions={[{ icon: icons.notifications, label: t('home.notifications'), testID: 'home-notifications', onPress: home.openNotices }]}
        />
      }>
      {summary ? (
        <>
          <SummaryHero
            summary={summary}
            updatedAt={home.updatedAt}
            refreshing={home.refreshing}
            onRefresh={home.refresh}
            onOpen={home.openTodaySales}
          />
          <SummaryTiles summary={summary} onDeposit={home.openDeposits} onMonth={home.openMonthSales} />
          {summary.failedCount ? <FailedRow count={summary.failedCount} onPress={home.openFailedTransactions} /> : null}
          <PrepayBanner available={summary.prepayAvailable} />
          {summary.weeklySales?.length ? <WeekCard days={summary.weeklySales} /> : null}
          {summary.recentTransactions?.length ? (
            <RecentCard
              items={summary.recentTransactions}
              showMerchant={home.showMerchant}
              onMore={home.openTransactions}
              onItem={home.openTransaction}
            />
          ) : null}
          {summary.store ? <StoreInfoCard store={summary.store} onMore={home.openMerchantInfo} /> : null}
        </>
      ) : (
        <SummaryStatus failed={home.failed} onRetry={home.retry} />
      )}
      <NoticeCard latestNotice={summary?.latestNotice} />
      <SupportCard />
      <LegalFooter />
    </TabScreen>
  );
}
