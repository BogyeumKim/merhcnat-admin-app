import { Column } from '@expo/ui';

import { pressableA11y } from './pressable-a11y';
import type { PressableBoxProps } from './pressable-box.types';

/**
 * 누르는 `@expo/ui` 면(카드·펼침 행·하단 반쪽 버튼). Android(기본)는 universal `onPress`(Compose `clickable` + M3 리플).
 * iOS 파일은 SwiftUI `Button` + plain 스타일로 누르는 동안 흐려짐을 보인다(`PressableRow`와 같은 방식).
 */
export function PressableBox({ onPress, label, value, testID, alignment, spacing, style, children }: PressableBoxProps) {
  return (
    <Column testID={testID} onPress={onPress} modifiers={pressableA11y(label, value)} alignment={alignment} spacing={spacing} style={style}>
      {children}
    </Column>
  );
}
