import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { useNativeColors } from '@/shared/theme';

import { TEXT_SIZES } from './native-text-style';
import { TONE_COLOR } from './native-text-tone';
import type { NativeTextTone, NativeTextVariant } from './native-text.types';

type AppTextProps = Pick<TextProps, 'style' | 'accessibilityLabel' | 'accessibilityRole' | 'testID' | 'numberOfLines'> & {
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

/** 가맹점명·공지 제목처럼 길이를 모르는 이름: 두 줄까지, 넘치면 …(토스 거래 목록). 누르면 전체 이름을 볼 수 있는 곳에만 쓴다. */
export const NAME_LINES = 2;

const TABULAR = ['tabular-nums'] as const;
/** variant별 기본 스크린 리더 역할(`NativeText`와 같음): 화면 제목은 따로 지정하지 않아도 제목으로 읽힌다. */
const DEFAULT_ROLE: Partial<Record<NativeTextVariant, TextProps['accessibilityRole']>> = { title: 'header', largeTitle: 'header' };

/**
 * RN 화면(홈 같은 직접 디자인한 화면)의 문구. variant·tone은 `NativeText`와 같은 토큰을 쓴다.
 * 그 밖은 RN 기본값: 시스템 글꼴 크기를 따른다(`allowFontScaling` 기본 true).
 * 줄바꿈: iOS는 한글을 어절 단위로 끊는다(`hangul-word`, RN 기본 `none`은 "변경/된"처럼 음절에서 끊었다, iPhone SE 실측).
 * Android에는 같은 설정이 없어 플랫폼 기본 줄바꿈이다.
 * `numberOfLines`는 서버가 준 긴 이름에만 쓴다(`NAME_LINES`). 앱 문구와 금액은 자르지 않는다.
 * `style`은 배치(flex 등)만 덮어쓴다.
 */
export function AppText({
  children,
  variant = 'body',
  tone = 'default',
  center,
  tabular,
  selectable,
  accessibilityRole = DEFAULT_ROLE[variant],
  style,
  ...rest
}: AppTextProps) {
  const colors = useNativeColors();

  return (
    <Text
      {...rest}
      accessibilityRole={accessibilityRole}
      selectable={selectable}
      lineBreakStrategyIOS="hangul-word"
      style={[
        TEXT_SIZES[variant],
        { color: TONE_COLOR[tone](colors), textAlign: center ? 'center' : 'left', fontVariant: tabular ? TABULAR : undefined },
        style,
      ]}>
      {children}
    </Text>
  );
}
