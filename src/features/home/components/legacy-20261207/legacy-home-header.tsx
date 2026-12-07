import { View } from 'react-native';

import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { ICON_BUTTON_TARGET } from '@/shared/ui/icon-button.types';
import { icons } from '@/shared/ui/icons';

import { CARD_INSET } from '../home-card';

/** 제목 왼쪽 여백 36 = 본문 여백 16 + 카드 안쪽 여백 20. 카드 안 글자와 같은 세로줄에 맞춘다. */
const TITLE_INSET = spacing.md + CARD_INSET;

type Props = {
  /** 이름표(상호 또는 "전체 가맹점"). 없으면(불러오는 중) 워드마크. 누를 수 없는 글자다. */
  title?: string;
  subtitle?: string;
  /** 부제가 곧 올 수 있다(여러 가맹점 계정, 받기 전): 그 줄 높이를 미리 비워 둔다. */
  reserveSubtitle?: boolean;
  notificationsLabel: string;
  /** 읽지 않은 알림이 있다: 종 위 빨간 점(숫자 없이 점만, 토스 홈 종). */
  unread?: boolean;
  onNotifications: () => void;
};

/** 읽지 않은 알림 점 지름. 종 글리프 오른쪽 위에 겹친다. */
const DOT = 8;

/**
 * 홈 상단 이름표 + 알림 버튼. 스크롤 내용의 첫 행이라 본문과 함께 스크롤된다(탭 다시 누르기·탭 바 최소화가 스크롤 뷰를 찾도록
 * 스크롤 뷰가 화면의 첫 요소여야 한다). 폭은 부모 컬럼(본문과 같은 최대 폭)을 따른다.
 * 받기 전에는 워드마크를 제목 한 줄 높이(보이지 않는 `figure` 글자, 글꼴 배율을 따름) 안에 두고, 부제가 올 계정은 그 줄도 비워 둔다:
 * 이름표가 들어와도 높이가 그대로라 아래 카드가 뛰지 않는다.
 */
export function HomeHeader({ title, subtitle, reserveSubtitle = false, notificationsLabel, unread = false, onNotifications }: Props) {
  const colors = useNativeColors();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingLeft: TITLE_INSET,
        paddingRight: spacing.sm,
        paddingTop: spacing.xs,
        paddingBottom: spacing.sm,
        minHeight: ICON_BUTTON_TARGET + spacing.sm,
      }}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        {title ? (
          <AppText variant="figure">{title}</AppText>
        ) : (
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
        )}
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
            <View
              testID="home-notifications-unread"
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: DOT,
                height: DOT,
                borderRadius: DOT / 2,
                backgroundColor: colors.action,
                borderWidth: 1.5,
                borderColor: colors.canvas,
              }}
            />
          ) : null}
        </View>
      </AppPressable>
    </View>
  );
}
