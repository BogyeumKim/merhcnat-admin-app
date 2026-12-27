import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText, NAME_LINES } from '@/shared/ui/app-text';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { IconBadge } from '@/shared/ui/icon-badge';
import { ICON_BUTTON_TARGET } from '@/shared/ui/icon-button.types';
import { icons } from '@/shared/ui/icons';
import { DISCLOSURE_SIZE } from '@/shared/ui/list-row-metrics';
import { EASE_OUT } from '@/shared/ui/motion';

import { CARD_INSET } from './home-card';

type Props = {
  /** 이름표(상호 또는 "전체 가맹점"). 없으면(불러오는 중) 워드마크(누를 수 없음). */
  title?: string;
  subtitle?: string;
  /** 부제가 곧 올 수 있다(여러 가맹점 계정, 받기 전): 그 줄 높이를 미리 비워 둔다. */
  reserveSubtitle?: boolean;
  /** 이름표를 누르면: 웹 가맹점 정보(단일은 상세, 여러 곳은 목록). */
  onOpenTitle: () => void;
  notificationsLabel: string;
  /** 읽지 않은 알림이 있다: 종 위 빨간 점(숫자 없이 점만, 토스 홈 종). */
  unread?: boolean;
  /** 없으면 종 버튼을 그리지 않는다(알림을 아직 열지 않음). */
  onNotifications?: () => void;
};

/** 읽지 않은 알림 점 지름. 종 글리프 오른쪽 위에 겹친다. */
const DOT = 8;
/** 점이 생길 때 한 번 커지며 나타난다. */
const DOT_IN = { animationName: { from: { opacity: 0, transform: [{ scale: 0.6 }] } }, animationDuration: '200ms', animationTimingFunction: EASE_OUT } as const;

/**
 * 홈 상단 이름표 + 알림 버튼. 스크롤 내용의 첫 행이라 본문과 함께 스크롤된다(탭 다시 누르기·탭 바 최소화가 스크롤 뷰를 찾도록
 * 스크롤 뷰가 화면의 첫 요소여야 한다). 폭은 부모 컬럼(본문과 같은 최대 폭)을 따른다.
 * 받기 전에는 워드마크를 제목 한 줄 높이(보이지 않는 `figure` 글자, 글꼴 배율을 따름) 안에 두고, 부제가 올 계정은 그 줄도 비워 둔다:
 * 이름표가 들어와도 높이가 그대로라 아래 카드가 뛰지 않는다.
 */
export function HomeHeader({ title, subtitle, reserveSubtitle = false, onOpenTitle, notificationsLabel, unread = false, onNotifications }: Props) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const reduceMotion = useReducedMotion();
  // 제목 왼쪽 여백 = 페이지 여백 + 카드 안쪽 여백: 카드 안 글자와 같은 세로줄에 맞춘다.
  const { gutter } = useWindowLayout();
  const titleInset = gutter + CARD_INSET;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingLeft: titleInset,
        // 종 버튼(44)의 글리프가 페이지 여백 근처에 오게 터치 영역 여유(8)만큼 덜 띄운다.
        paddingRight: gutter - spacing.sm,
        paddingTop: spacing.xs,
        paddingBottom: spacing.sm,
        minHeight: ICON_BUTTON_TARGET + spacing.sm,
      }}>
      {title ? (
        // 이름표 + 쉐브론 = 가맹점 정보로 가는 버튼(토스·배민 사장님 홈의 가게 이름 >). 긴 상호는 두 줄까지 보이고, 전체 이름은 눌러서 여는 가맹점 정보에 있다.
        // 누름 표시가 글자에 붙지 않게 왼쪽 여백만큼 바깥으로 넓히고 같은 만큼 안쪽 여백을 준다(글자 위치 그대로).
        <AppPressable
          testID="home-merchant-info"
          label={[title, subtitle, t('home.openMerchantInfo')].filter(Boolean).join(', ')}
          onPress={onOpenTitle}
          style={{
            flex: 1,
            minHeight: ICON_BUTTON_TARGET,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            marginLeft: -spacing.sm,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            overflow: 'hidden',
          }}>
          {/* 카드가 아니라 canvas 바로 위라 회색 타일이 묻힌다: 흰 타일. */}
          <IconBadge icon="store" onWash />
          <View style={{ flex: 1, gap: spacing.xxs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <AppText variant="figure" numberOfLines={NAME_LINES} style={{ flexShrink: 1 }}>
                {title}
              </AppText>
              <AppIcon name={icons.chevronRight} size={DISCLOSURE_SIZE} color={colors.secondaryText} />
            </View>
            {subtitle ? (
              <AppText variant="subhead" tone="secondary">
                {subtitle}
              </AppText>
            ) : reserveSubtitle ? (
              <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <AppText variant="subhead">{' '}</AppText>
              </View>
            ) : null}
          </View>
        </AppPressable>
      ) : (
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <View>
            <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <AppText variant="figure" style={{ opacity: 0 }}>
                {' '}
              </AppText>
            </View>
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, justifyContent: 'center' }}>
              <BrandLogo height={26} />
            </View>
          </View>
          {reserveSubtitle ? (
            <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <AppText variant="subhead">{' '}</AppText>
            </View>
          ) : null}
        </View>
      )}
      {onNotifications ? (
        <AppPressable
          testID="home-notifications"
          label={notificationsLabel}
          onPress={onNotifications}
          style={{
            width: ICON_BUTTON_TARGET,
            height: ICON_BUTTON_TARGET,
            borderRadius: ICON_BUTTON_TARGET / 2,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <View>
            <AppIcon name={icons.notifications} size={24} color={colors.ink} />
            {unread ? (
              <Animated.View
                testID="home-notifications-unread"
                style={[reduceMotion ? null : DOT_IN, {
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: DOT,
                  height: DOT,
                  borderRadius: DOT / 2,
                  backgroundColor: colors.action,
                  borderWidth: 1.5,
                  borderColor: colors.canvas,
                }]}
              />
            ) : null}
          </View>
        </AppPressable>
      ) : null}
    </View>
  );
}
