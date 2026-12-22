import type { PropsWithChildren } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { useNativeColors } from '@/shared/theme';

/**
 * iOS 누름 표시(HIG: 하이라이트). Android는 M3 리플(`pressOverlay`)이라 바꾸지 않는다.
 * 작은 대상(아이콘 버튼·링크·버튼·타일)은 0.7 투명도, 카드·행(`highlight`)은 비쳐 보이지 않게 `tonal` 바탕(iOS 표 셀 하이라이트).
 */
const PRESSED_OPACITY = 0.7;
const IOS = process.env.EXPO_OS === 'ios';

type AppPressableProps = PropsWithChildren<{
  onPress: () => void;
  /** 스크린 리더 이름. 안의 문구를 하나로 합쳐 읽힌다. */
  label: string;
  testID?: string;
  /** 카드·목록 행: iOS 누름을 투명도 대신 `tonal` 바탕으로 보인다. */
  highlight?: boolean;
  /** 보이는 모양보다 넓은 터치 영역(작은 알약 버튼을 44 터치 높이로). */
  hitSlop?: number;
  /** 고른 상태(차트에서 고른 날 등). 스크린 리더가 "선택됨"으로 읽는다. */
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}>;

/**
 * RN 화면의 눌리는 영역(카드, 행, 버튼). 역할은 버튼, 누름 표시는 Android 리플·iOS 투명도.
 * 둥근 면의 리플이 모서리 밖으로 나가지 않게 `style`에 `overflow: 'hidden'`을 함께 준다.
 */
export function AppPressable({ onPress, label, testID, highlight = false, hitSlop, selected, style, children }: AppPressableProps) {
  const colors = useNativeColors();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      hitSlop={hitSlop}
      android_ripple={{ color: colors.pressOverlay, foreground: true }}
      style={({ pressed }) => [
        style,
        IOS && pressed ? (highlight ? { backgroundColor: colors.tonal } : { opacity: PRESSED_OPACITY }) : null,
      ]}>
      {children}
    </Pressable>
  );
}
