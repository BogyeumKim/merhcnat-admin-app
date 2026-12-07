import { spacing, useNativeColors } from '@/shared/theme';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { BUTTON_MIN_HEIGHT } from '@/shared/ui/native-button-metrics';

type HomeButtonProps = {
  label: string;
  onPress: () => void;
  testID?: string;
};

/**
 * 홈 카드 안의 주 행동 pill 버튼(`NativeButton` filled와 같은 모양: 최소 높이 56, 완전 둥근 모서리, 라벨 17 굵게).
 * 높이는 최소값이라 큰 글꼴에서 라벨이 두 줄이 되면 늘어난다.
 */
export function HomeButton({ label, onPress, testID }: HomeButtonProps) {
  const colors = useNativeColors();

  return (
    <AppPressable
      testID={testID}
      label={label}
      onPress={onPress}
      style={{
          minHeight: BUTTON_MIN_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          borderRadius: BUTTON_MIN_HEIGHT / 2,
          backgroundColor: colors.action,
          overflow: 'hidden',
        }}>
      <AppText variant="headline" center style={{ color: colors.onAction, flexShrink: 1 }}>
        {label}
      </AppText>
    </AppPressable>
  );
}
