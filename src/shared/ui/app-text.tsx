import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { useNativeColors } from '@/shared/theme';

import { TEXT_SIZES } from './native-text-style';
import { TONE_COLOR } from './native-text-tone';
import type { NativeTextTone, NativeTextVariant } from './native-text.types';

type AppTextProps = Pick<TextProps, 'style' | 'accessibilityLabel' | 'testID'> & {
  children: ReactNode;
  /** `NativeText`와 같은 이름·크기 토큰(`TEXT_SIZES`). */
  variant?: NativeTextVariant;
  tone?: NativeTextTone;
  center?: boolean;
  /** 고정 폭 숫자(금액·시각). */
  tabular?: boolean;
  /** 길게 눌러 복사(사업자번호 등). */
  selectable?: boolean;
};

const TABULAR = ['tabular-nums'] as const;

/**
 * RN 화면(홈 같은 직접 디자인한 화면)의 문구. variant·tone은 `NativeText`와 같은 토큰을 쓴다.
 * 그 밖은 RN 기본값: 시스템 글꼴 크기를 따른다(`allowFontScaling` 기본 true).
 * 줄바꿈: iOS는 한글을 어절 단위로 끊는다(`hangul-word`, RN 기본 `none`은 "변경/된"처럼 음절에서 끊었다, iPhone SE 실측).
 * Android RN `Text`에는 같은 설정이 없다(`NativeText`는 Compose `WORD_LINE_BREAK`).
 * `style`은 배치(flex 등)만 덮어쓴다.
 */
export function AppText({ children, variant = 'body', tone = 'default', center, tabular, selectable, style, ...rest }: AppTextProps) {
  const colors = useNativeColors();
  const isHeader = variant === 'title' || variant === 'largeTitle';

  return (
    <Text
      {...rest}
      selectable={selectable}
      lineBreakStrategyIOS="hangul-word"
      accessibilityRole={isHeader ? 'header' : undefined}
      style={[
        TEXT_SIZES[variant],
        { color: TONE_COLOR[tone](colors), textAlign: center ? 'center' : 'left', fontVariant: tabular ? TABULAR : undefined },
        style,
      ]}>
      {children}
    </Text>
  );
}
