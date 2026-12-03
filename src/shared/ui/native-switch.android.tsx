import { Column, Row, Switch } from '@expo/ui/jetpack-compose';
import {
  defaultMinSize,
  fillMaxWidth,
  IntrinsicSize,
  testID as testIDModifier,
  toggleable,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';

import { spacing, useNativeColors } from '@/shared/theme';

import type { NativeSwitchProps } from './native-switch.types';
import { NativeText } from './native-text';

/** Material 최소 터치 영역(48dp). */
const MIN_INTERACTIVE = [defaultMinSize({ minWidth: 48, minHeight: 48 })];
const LABEL = [weight(1)];
const ROW_GAP = { spacedBy: spacing.sm } as const;

/**
 * Android: Material 3 `Switch`에 브랜드 색을 `colors`(M3 `SwitchDefaults.colors`)로 명시한다. universal `Switch`는 `colors`를 넘기지 않아
 * Host `seedColor`로 만든 색 체계를 쓰는데, 빨간 seed의 primary는 칙칙한 적갈색이 된다(`native-button.android.tsx`와 같은 이유, 펼친 Fold 실측).
 * 역할 대응(M3 Switch 토큰): 켜짐 track = primary(`action`), thumb = onPrimary(`onAction`), 꺼짐 track = surfaceContainerHighest(`field`),
 * thumb·테두리 = outline(`fieldBorder`). 비활성은 M3 사양 불투명도(내용 38% `disabledContent`, 컨테이너 12% `disabledContainer`)를 앱 글자색 기준으로
 * 명시하고 라벨도 흐리게 한다: 기본값은 seed 색 체계에서 나와, 꺼진 비활성 스위치가 꺼진 활성 스위치와 거의 같아 보였다(생체 미등록 기기, 2026-12-04).
 * iOS는 SwiftUI `disabled`가 라벨·스위치를 함께 흐리게 한다(기본 파일).
 * 행 구조는 universal `Switch`와 같다: 행 전체가 `toggleable`(role switch)이고 스위치 자체는 클릭을 받지 않는다(스크린 리더가 한 번만 읽음).
 * 라벨은 `NativeText`(한글 단어 단위 줄바꿈).
 */
export function NativeSwitch({ value, onValueChange, label, disabled, testID }: NativeSwitchProps) {
  const colors = useNativeColors();

  return (
    <Row
      verticalAlignment="center"
      horizontalArrangement={ROW_GAP}
      modifiers={[
        fillMaxWidth(),
        width(IntrinsicSize.Max),
        toggleable(value, () => !disabled && onValueChange(!value), { role: 'switch', enabled: !disabled }),
      ]}>
      <Column modifiers={LABEL}>
        <NativeText tone={disabled ? 'disabled' : 'default'}>{label}</NativeText>
      </Column>
      <Switch
        value={value}
        enabled={!disabled}
        colors={{
          checkedThumbColor: colors.onAction,
          checkedTrackColor: colors.action,
          checkedBorderColor: colors.action,
          checkedIconColor: colors.action,
          uncheckedThumbColor: colors.fieldBorder,
          uncheckedTrackColor: colors.field,
          uncheckedBorderColor: colors.fieldBorder,
          uncheckedIconColor: colors.field,
          disabledCheckedTrackColor: colors.disabledContainer,
          disabledCheckedThumbColor: colors.card,
          disabledCheckedBorderColor: colors.disabledContainer,
          disabledCheckedIconColor: colors.disabledContent,
          disabledUncheckedTrackColor: colors.disabledContainer,
          disabledUncheckedThumbColor: colors.disabledContent,
          disabledUncheckedBorderColor: colors.disabledContainer,
          disabledUncheckedIconColor: colors.disabledContainer,
        }}
        modifiers={testID ? [...MIN_INTERACTIVE, testIDModifier(testID)] : MIN_INTERACTIVE}
      />
    </Row>
  );
}
