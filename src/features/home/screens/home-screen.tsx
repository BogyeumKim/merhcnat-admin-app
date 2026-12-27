import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { useTabBarInset } from '@/shared/lib/use-tab-bar-inset';
import { CONTENT_WIDTHS, radius, spacing, useNativeColors, useSidePadding, useWindowLayout } from '@/shared/theme';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { FadeCover } from '@/shared/ui/fade-cover';
import { ICON_BUTTON_TARGET } from '@/shared/ui/icon-button.types';

import { AmountCard } from '../components/amount-card';
import { HomeColumns } from '../components/home-columns';
import { HomeHeader } from '../components/home-header';
import { HomeSkeletonCard } from '../components/home-skeleton';
import { HourlySalesCard } from '../components/hourly-sales-card';
import { MonthCompare } from '../components/month-compare';
import { NoticesCard } from '../components/notices-card';
import { QuickMenuCard } from '../components/quick-menu-card';
import { SettlementWeek } from '../components/settlement-week';
import { SummaryHero } from '../components/summary-hero';
import { TodoCard } from '../components/todo-card';
import { useHomeScreen } from '../hooks/use-home-screen';
import { HOME_PANE_FLEX, type HomeCardId } from '../model/home-layout';

const SKELETON_OVER_CARD = { position: 'absolute', top: 0, left: 0, right: 0 } as const;

/**
 * 홈 화면(판매자 대시보드, 2026-12-23 재설계). RN View/Text로 직접 그린다.
 * 모든 계정 유형이 같은 틀이고 문구·데이터만 다르다(`homeScopeOf`). `canvas` 배경 위에 카드를 쌓는다.
 *
 * 배치는 `model/home-layout.ts`의 `HOME_CARDS` 한 표가 정한다(창 크기 분기 없음): 한 칸이면 표 순서대로,
 * 두 칸(넓은 창 ≥ 600, 폭 비율 `HOME_PANE_FLEX`)이면 표의 `pane`대로 나눈다. 맨 아래 가운데 "금액 숨기기" 글자 링크(신한 SOL).
 * 요약 전 첫 로딩은 요약에 기대는 카드 자리마다 정적 스켈레톤. 첫 로딩이 실패해도 같은 카드를 그리고 값만 "-"이며, 대표 카드의 "HH:mm 기준 ↻"가
 * "불러오지 못했어요 ↻"로 바뀔 뿐이다(오류 카드·실패 전용 버튼 없음). 당겨서 새로고침도 같은 새로고침이다.
 *
 * 스크롤 뷰가 화면의 첫 자식 사슬이다(`collapsable={false}` 래퍼 → `ScrollView`): `NativeTabs`가 이 스크롤 뷰로 탭 다시 누르기(맨 위로),
 * iOS 자동 인셋, 스크롤 시 탭 바 최소화를 붙인다. 래퍼가 위 여백(`useScreenTopInset`)과 좌우 safe area를 가진다.
 * 상태 표시줄 영역은 스크롤 뷰 뒤(위)의 보호 막이 페이지 배경색으로 덮는다(edge-to-edge 표준).
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const home = useHomeScreen();
  const { dashboardColumns, widthClass, gutter } = useWindowLayout();
  const colors = useNativeColors();
  const topInset = useScreenTopInset();
  const tabBarInset = useTabBarInset();
  const maxWidth = CONTENT_WIDTHS[dashboardColumns > 1 ? 'dashboard' : 'form'];
  // 두 칸은 창 전체에 걸친 배치라 로그인 두 칸(`PlainFormScreen`)처럼 늘 양쪽을 같게 둔다(0): 펼친 Duo에서 카드가 한쪽으로 쏠려 보였다(사용자 지적).
  const sidePadding = useSidePadding(dashboardColumns > 1 ? 0 : maxWidth);
  // 요약에 기대는 카드: 받았거나 첫 로딩이 실패하면 실제 카드, 아니면 스켈레톤(로딩 문구는 대표 카드 스켈레톤 한 곳만 읽는다).
  // 받는 순간 스켈레톤은 실제 카드 위로 겹쳐 옅어진다(카드가 번쩍 바뀌지 않게). 그 뒤 높이는 실제 카드가 정한다.
  const loaded = (id: HomeCardId, node: ReactNode, label?: string) => (
    <View>
      {home.ready ? node : null}
      <FadeCover visible={!home.ready} style={home.ready ? SKELETON_OVER_CARD : null}>
        <HomeSkeletonCard id={id} label={label} />
      </FadeCover>
    </View>
  );

  return (
    <View
      collapsable={false}
      style={{
        flex: 1,
        backgroundColor: colors.canvas,
        paddingTop: topInset,
        ...sidePadding,
      }}>
      {/* 아래 여백: iOS는 `automatic`이 탭 바만큼 인셋(`tabBarInset` 0), Android는 탭 바 + 내비게이션 인셋(react-native-screens#4664 우회). */}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: tabBarInset }}
        refreshControl={<RefreshControl refreshing={home.pulling} onRefresh={home.pullToRefresh} tintColor={colors.secondaryText} colors={[colors.action]} />}>
        <View style={{ width: '100%', maxWidth, alignSelf: 'center' }}>
          <HomeHeader
            title={home.header.title}
            subtitle={home.header.subtitle}
            reserveSubtitle={home.header.reserveSubtitle}
            onOpenTitle={home.header.onOpen}
            notificationsLabel={home.notificationsLabel}
            unread={home.unread}
            onNotifications={home.openNotifications}
          />
          <View style={{ paddingTop: spacing.sm, paddingHorizontal: gutter }}>
            <HomeColumns
              columns={dashboardColumns}
              paneFlex={HOME_PANE_FLEX[widthClass]}
              cards={{
                hero: loaded(
                  'hero',
                  <SummaryHero
                    view={home.hero}
                    week={home.week}
                    animate={home.animate}
                    status={home.status}
                    refreshing={home.refreshing}
                    onRefresh={home.refresh}
                    onOpen={home.openTodaySales}
                  />,
                  t('home.loading'),
                ),
                todo: loaded('todo', <TodoCard items={home.todos} notice={home.todoNotice} />),
                settlement: loaded(
                  'settlement',
                  <AmountCard
                    testID="home-settlement"
                    view={home.settlement}
                    action={{ label: t('home.history'), onPress: home.openSettlementHistory, testID: 'home-settlement-history' }}>
                    <SettlementWeek view={home.settlementWeek} />
                  </AmountCard>,
                ),
                month: loaded(
                  'month',
                  <AmountCard
                    testID="home-month"
                    view={home.month}
                    action={{ label: t('home.reportLink'), onPress: home.openSalesReport, testID: 'home-sales-report' }}>
                    <MonthCompare view={home.monthCompare} animate={home.animate} />
                  </AmountCard>,
                ),
                hours: loaded('hours', <HourlySalesCard view={home.hourlySales} animate={home.animate} />),
                // 요약과 무관한 이동이라 로딩·실패에도 그대로 쓴다.
                quick: <QuickMenuCard items={home.quickMenu} />,
                // 로딩·실패에도 같은 카드(행 안에서 막대·"-"): 스켈레톤 카드로 바꾸지 않는다.
                notices: <NoticesCard {...home.notices} />,
              }}
            />
            {/* 금액 숨기기(신한 SOL 홈 맨 아래 글자 링크): 로컬 설정만 바꾸므로 잠금이 필요 없다. 설정 > 일반에도 같은 스위치가 있다. */}
            <AppPressable
              testID="home-toggle-amounts"
              label={home.amountsHidden ? t('home.showAmounts') : t('home.hideAmounts')}
              onPress={home.toggleAmounts}
              style={{
                alignSelf: 'center',
                minHeight: ICON_BUTTON_TARGET,
                justifyContent: 'center',
                paddingHorizontal: spacing.md,
                marginTop: spacing.sm,
                borderRadius: radius.sm,
                overflow: 'hidden',
              }}>
              <AppText variant="subhead" tone="secondary">
                {home.amountsHidden ? t('home.showAmounts') : t('home.hideAmounts')}
              </AppText>
            </AppPressable>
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
