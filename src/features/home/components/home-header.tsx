import { View } from 'react-native';

import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { ICON_BUTTON_TARGET } from '@/shared/ui/icon-button.types';
import { icons } from '@/shared/ui/icons';

import { CARD_INSET } from './home-card';

/** 제목 왼쪽 여백 36 = 본문 여백 16 + 카드 안쪽 여백 20. 카드 안 글자와 같은 세로줄에 맞춘다. */
const TITLE_INSET = spacing.md + CARD_INSET;

type Props = {
  /** 이름표(상호 또는 "전체 가맹점"). 없으면(불러오는 중) 워드마크. 누를 수 없는 글자다. */
  title?: string;
  subtitle?: string;
  notificationsLabel: string;
  onNotifications: () => void;
};

/**
 * 홈 상단 이름표 + 알림 버튼. 스크롤 내용의 첫 행이라 본문과 함께 스크롤된다(탭 다시 누르기·탭 바 최소화가 스크롤 뷰를 찾도록
 * 스크롤 뷰가 화면의 첫 요소여야 한다). 폭은 부모 컬럼(본문과 같은 최대 폭)을 따른다.
 */
export function HomeHeader({ title, subtitle, notificationsLabel, onNotifications }: Props) {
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
          <>
            <AppText variant="figure">{title}</AppText>
            {subtitle ? (
              <AppText variant="subhead" tone="secondary">
                {subtitle}
              </AppText>
            ) : null}
          </>
        ) : (
          <BrandLogo height={26} />
        )}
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
        <AppIcon name={icons.notifications} size={24} color={colors.ink} />
      </AppPressable>
    </View>
  );
}
