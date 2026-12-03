import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '@/shared/i18n';
import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { CONTENT_WIDTHS, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';

import { LegacyHomeColumns } from './legacy-home-columns';
import { useLegacyHomeScreen } from './legacy-use-home-screen';
import { LegacyWeekCard } from './legacy-week-card';
import { FirstSaleCard } from '../components/first-sale-card';
import { HomeHeader } from '../components/home-header';
import { LegalFooter } from '../components/legal-footer';
import { NoticeCard } from '../components/notice-card';
import { PaymentMethodsCard } from '../components/payment-methods-card';
import { PrepayBanner } from '../components/prepay-banner';
import { QuickActionsCard } from '../components/quick-actions-card';
import { StoreInfoCard } from '../components/store-info-card';
import { SummaryHero } from '../components/summary-hero';
import { SummaryStatus } from '../components/summary-status';
import { SummaryTiles } from '../components/summary-tiles';
import { SupportCard } from '../components/support-card';
import { TodoCard } from '../components/todo-card';
import { todayIsoDate } from '../model/format';

/**
 * (백업 2026-12-03, 라우트 미연결) 홈 화면(대시보드: 읽기 전용 한눈 보기 + 할 일·자주 쓰는 기능). RN View/Text로 직접 그린다(2026-12-02 사용자 결정, `@expo/ui` 판은
 * `legacy-expo-ui/`에 백업). 모든 계정 유형이 같은 틀이고 문구·데이터만 다르다(`homeScopeOf`). `canvas` 배경 위에 카드를 쌓는다. 순서:
 * 상단 이름표 + 알림 → [오늘 매출(대표) → 확인할 일 → 첫 결제 안내 → 입금 예정·이번 달 타일 → 자주 쓰는 기능 → 내 가맹점]
 * → [최근 7일 막대 → 결제수단별 매출 → 선지급 배너 → 공지/혜택 → 고객센터] → 약관·버전.
 * 넓은 창은 앞 묶음을 왼쪽 칸, 뒤 묶음 + 약관을 오른쪽 칸에 둔다(`HomeColumns`, 칸 수 `dashboardColumns`).
 * 요약을 받은 뒤에는 서버가 선택 블록을 보내든 말든 모든 카드를 같은 자리에 그리고, 값이 없으면 카드 안 빈 상태를 보인다
 * (2026-12-02 사용자 결정 "모든 계정 같은 틀"). 아직 결제가 없으면(`firstSale`) 7일 카드의 빈 상태에 더해 첫 결제 안내 카드를 보인다.
 * 요약 전(로딩·첫 실패)에는 요약에 기대는 카드(대표·타일·가맹점·7일·결제수단·공지) 대신 `SummaryStatus`만 둔다(빈 상태가 로딩 중에 깜박이지 않게).
 *
 * 스크롤 뷰가 화면의 첫 자식 사슬이다(`collapsable={false}` 래퍼 → `ScrollView`): `NativeTabs`가 이 스크롤 뷰를 찾아 탭 다시 누르기(맨 위로),
 * iOS 자동 인셋(Liquid Glass 탭 바 아래로 스크롤), 스크롤 시 탭 바 최소화를 붙인다. 래퍼가 위 여백(`useScreenTopInset`)을 가져 스크롤 영역이
 * 상태 표시줄 아래에서 잘린다(Android edge-to-edge에서 글자가 시계 아래로 지나가지 않게). 그래서 iOS `automatic`은 아래(탭 바)만 더한다.
 * Android 아래 인셋은 `NativeTabs`가 처리한다. 좌우 safe area(접힌 Duo 카메라 쪽)는 래퍼가 준다.
 */
export function LegacyHomeScreen() {
  const { t } = useTranslation();
  const home = useLegacyHomeScreen();
  const { summary } = home;
  const { dashboardColumns } = useWindowLayout();
  const colors = useNativeColors();
  const insets = useSafeAreaInsets();
  const topInset = useScreenTopInset();
  const maxWidth = CONTENT_WIDTHS[dashboardColumns > 1 ? 'dashboard' : 'form'];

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
      <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1 }}>
        <View style={{ width: '100%', maxWidth, alignSelf: 'center' }}>
          <HomeHeader
            title={home.header.title}
            subtitle={home.header.subtitle}
            notificationsLabel={t('home.notifications')}
            onNotifications={home.openNotices}
          />
          <View style={{ paddingTop: spacing.md, paddingHorizontal: spacing.md }}>
            <LegacyHomeColumns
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
                    <TodoCard items={home.todos} />
                    {home.firstSale ? <FirstSaleCard onRequestPayment={home.openPaymentRequests} /> : null}
                    <SummaryTiles summary={summary} today={todayIsoDate(new Date(home.updatedAt))} onDeposit={home.openDeposits} onMonth={home.openMonthSales} />
                    <QuickActionsCard items={home.quickActions} />
                    <StoreInfoCard store={summary.store} onMore={home.openMerchantInfo} />
                  </>
                ) : (
                  <SummaryStatus failed={home.failed} onRetry={home.retry} />
                )
              }
              end={
                <>
                  {summary ? (
                    <>
                      <LegacyWeekCard days={home.weekDays} asOf={home.updatedAt} />
                      <PaymentMethodsCard methods={summary.paymentMethodSales} />
                    </>
                  ) : null}
                  <PrepayBanner />
                  {summary ? <NoticeCard latestNotice={summary.latestNotice} /> : null}
                  <SupportCard />
                </>
              }
              footer={<LegalFooter />}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
