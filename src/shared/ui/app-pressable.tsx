import type { PropsWithChildren } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { useNativeColors } from '@/shared/theme';

/** iOS 누름 표시(HIG: 하이라이트). Android는 M3 리플(`pressOverlay`)이라 투명도를 바꾸지 않는다. */
const PRESSED_OPACITY = 0.6;
const IOS = process.env.EXPO_OS === 'ios';

type AppPressableProps = PropsWithChildren<{
  onPress: () => void;
  /** 스크린 리더 이름. 안의 문구를 하나로 합쳐 읽힌다. */
  label: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}>;

/**
 * RN 화면의 눌리는 영역(카드, 행, 버튼). 역할은 버튼, 누름 표시는 Android 리플·iOS 투명도.
 * 둥근 면의 리플이 모서리 밖으로 나가지 않게 `style`에 `overflow: 'hidden'`을 함께 준다.
 */
export function AppPressable({ onPress, label, testID, style, children }: AppPressableProps) {
  const colors = useNativeColors();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: colors.pressOverlay, foreground: true }}
      style={({ pressed }) => [style, IOS && pressed ? { opacity: PRESSED_OPACITY } : null]}>
      {children}
    </Pressable>
  );
}
