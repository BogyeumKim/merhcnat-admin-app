import { Text } from '@expo/ui';

import { useNativeColors } from '@/shared/theme';

import { TEXT_SIZES } from './native-text-style';
import { TONE_COLOR } from './native-text-tone';
import type { NativeTextProps } from './native-text.types';

/**
 * `@expo/ui` 트리(`Host`) 안에 그리는 텍스트 (Android, 플랫폼 중립). iOS는 SwiftUI 텍스트 스타일(Dynamic Type)을 쓰는 `native-text.ios.tsx`.
 * `accessibilityRole`은 무시한다: @expo/ui 58.2.0 Compose `semantics`에 heading이 없다.
 * 줄바꿈은 플랫폼 기본이다(한글이 음절에서 끊길 수 있음, 2026-12-07 사용자 결정: 토스처럼 특별한 줄바꿈 규칙을 두지 않는다).
 */
export function NativeText({ children, variant = 'body', tone = 'default', center }: NativeTextProps) {
  const colors = useNativeColors();
  const color = TONE_COLOR[tone](colors);

  return <Text textStyle={{ ...TEXT_SIZES[variant], color, textAlign: center ? 'center' : 'left' }}>{children}</Text>;
}
