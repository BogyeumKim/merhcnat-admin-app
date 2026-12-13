import { Text } from '@expo/ui';
import { accessibilityAddTraits, font, monospacedDigit, textSelection } from '@expo/ui/swift-ui/modifiers';

import { useNativeColors } from '@/shared/theme';

import { TONE_COLOR } from './native-text-tone';
import type { NativeTextProps, NativeTextVariant } from './native-text.types';

type NativeTextRole = NonNullable<NativeTextProps['accessibilityRole']>;

/** SwiftUI 텍스트 스타일은 사용자의 Dynamic Type 설정(접근성 크기 포함)에 따라 커진다. */
const textStyles = {
  display: font({ textStyle: 'largeTitle', weight: 'heavy' }),
  figure: font({ textStyle: 'title3', weight: 'heavy' }),
  largeTitle: font({ textStyle: 'title', weight: 'bold' }),
  title: font({ textStyle: 'title2', weight: 'bold' }),
  headline: font({ textStyle: 'headline' }),
  label: font({ textStyle: 'subheadline', weight: 'semibold' }),
  fieldLabel: font({ textStyle: 'footnote', weight: 'bold' }),
  body: font({ textStyle: 'body' }),
  subhead: font({ textStyle: 'subheadline' }),
  caption: font({ textStyle: 'caption' }),
} as const;

/** variant별 기본 스크린 리더 역할: 화면 제목은 따로 지정하지 않아도 제목으로 읽힌다. */
const DEFAULT_ROLE: Partial<Record<NativeTextVariant, NativeTextRole>> = { title: 'header', largeTitle: 'header' };
const ROLE_TRAIT: Record<NativeTextRole, ReturnType<typeof accessibilityAddTraits>> = { header: accessibilityAddTraits(['isHeader']) };
const selectableText = textSelection(true);
const tabularDigits = monospacedDigit();

export function NativeText({ children, variant = 'body', tone = 'default', center, selectable, tabular, accessibilityRole = DEFAULT_ROLE[variant] }: NativeTextProps) {
  const colors = useNativeColors();
  const color = TONE_COLOR[tone](colors);
  const modifiers = [
    textStyles[variant],
    ...(accessibilityRole ? [ROLE_TRAIT[accessibilityRole]] : []),
    ...(tabular ? [tabularDigits] : []),
    ...(selectable ? [selectableText] : []),
  ];

  return (
    <Text modifiers={modifiers} textStyle={{ color, textAlign: center ? 'center' : 'left' }}>
      {children}
    </Text>
  );
}
