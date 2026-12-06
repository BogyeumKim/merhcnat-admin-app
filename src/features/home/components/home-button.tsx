import type { ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';

import { spacing, useNativeColors } from '@/shared/theme';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { BUTTON_MIN_HEIGHT } from '@/shared/ui/native-button-metrics';

type Variant = 'filled' | 'secondary' | 'tonal';

type HomeButtonProps = {
  label: string;
  onPress: () => void;
  /** 역할 이름(`NativeButton`과 같은 뜻): 주 행동 `filled`, 주가 아닌 긍정 행동(다시 시도) `secondary`, 취소·나중에 `tonal`. */
  variant?: Variant;
  /** 보이는 라벨보다 구체적인 스크린 리더 이름. */
  accessibilityLabel?: string;
  /** 라벨 앞 장식 아이콘. */
  leading?: ReactNode;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * 홈 카드 안의 pill 버튼(`NativeButton`과 같은 모양: 최소 높이 56, 완전 둥근 모서리, 라벨 17 굵게). 좌우 여백 16: 24면 iPhone SE 기본 글꼴에서 [카카오톡][전화] 짝이 위아래로 쌓였다.
 * 높이는 최소값이라 큰 글꼴에서 라벨이 두 줄이 되면 늘어난다.
 */
export function HomeButton({ label, onPress, variant = 'filled', accessibilityLabel, leading, testID, style }: HomeButtonProps) {
  const colors = useNativeColors();
  const look = {
    filled: { backgroundColor: colors.action, borderColor: colors.action, color: colors.onAction },
    tonal: { backgroundColor: colors.tonal, borderColor: colors.tonal, color: colors.text },
    secondary: { backgroundColor: colors.actionSurface, borderColor: colors.actionSurface, color: colors.actionText },
  }[variant];

  return (
    <AppPressable
      testID={testID}
      label={accessibilityLabel ?? label}
      onPress={onPress}
      style={[
        {
          minHeight: BUTTON_MIN_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          borderRadius: BUTTON_MIN_HEIGHT / 2,
          borderWidth: 1,
          borderColor: look.borderColor,
          backgroundColor: look.backgroundColor,
          overflow: 'hidden',
        },
        style,
      ]}>
      {leading}
      <AppText variant="headline" center style={{ color: look.color, flexShrink: 1 }}>
        {label}
      </AppText>
    </AppPressable>
  );
}
