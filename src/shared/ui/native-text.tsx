import { Text } from '@expo/ui';

import { useNativeColors } from '@/shared/theme';

import { TEXT_SIZES } from './native-text-style';
import { TONE_COLOR } from './native-text-tone';
import type { NativeTextProps } from './native-text.types';

/**
 * `@expo/ui` 트리(`Host`) 안에 그리는 텍스트의 플랫폼 중립 폴백. 실제 구현은 플랫폼 파일이다:
 * iOS는 SwiftUI 텍스트 스타일(Dynamic Type), Android는 한글 어절 단위 줄바꿈을 켠 Compose `Text`.
 */
export function NativeText({ children, variant = 'body', tone = 'default', center }: NativeTextProps) {
  const colors = useNativeColors();
  const color = TONE_COLOR[tone](colors);

  return <Text textStyle={{ ...TEXT_SIZES[variant], color, textAlign: center ? 'center' : 'left' }}>{children}</Text>;
}
