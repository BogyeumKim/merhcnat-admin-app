import { Text } from '@expo/ui/jetpack-compose';

import { useNativeColors } from '@/shared/theme';

import { PARAGRAPH_VARIANTS, TEXT_SIZES, WORD_LINE_BREAK } from './native-text-style';
import { TONE_COLOR } from './native-text-tone';
import type { NativeTextProps } from './native-text.types';

/**
 * Android: Compose `Text`를 직접 쓴다. universal `Text`는 `lineBreak`를 넘기지 않아 제목·라벨의 한글이 음절마다 끊긴다
 * (`WORD_LINE_BREAK` 참고, 본문 variant는 기본 줄바꿈). 크기·색·정렬은 기본 파일과 같다.
 */
// `selectable`/`tabular`는 Android에서 아직 무시한다(`native-text.types.ts` 참고).
export function NativeText({ children, variant = 'body', tone = 'default', center }: NativeTextProps) {
  const colors = useNativeColors();

  return (
    <Text
      color={TONE_COLOR[tone](colors)}
      style={{ ...TEXT_SIZES[variant], textAlign: center ? 'center' : 'left', lineBreak: PARAGRAPH_VARIANTS.has(variant) ? undefined : WORD_LINE_BREAK }}>
      {children}
    </Text>
  );
}
