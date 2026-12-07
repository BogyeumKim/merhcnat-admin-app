import { Column } from '@expo/ui';
import { Button } from '@expo/ui/swift-ui';
import { accessibilityLabel, accessibilityValue, buttonStyle, contentShape, shapes } from '@expo/ui/swift-ui/modifiers';

import type { PressableBoxProps } from './pressable-box.types';

/** 면의 빈 곳까지 탭을 받는다. */
const HIT_AREA = [contentShape(shapes.rectangle())];

/**
 * 누르는 면(iOS): SwiftUI `Button` + plain 스타일이라 누르는 동안 시스템 하이라이트(흐려짐)가 보인다(universal `onPress`는 탭 제스처뿐이라
 * 누름 표시가 없었다, `PressableRow`와 같은 방식). 버튼이라 VoiceOver가 안쪽 문구를 합쳐 "…, 버튼"으로 읽는다.
 */
export function PressableBox({ onPress, label, value, testID, alignment, spacing, style, children }: PressableBoxProps) {
  return (
    <Button
      testID={testID}
      onPress={onPress}
      modifiers={[buttonStyle('plain'), ...(label ? [accessibilityLabel(label)] : []), ...(value ? [accessibilityValue(value)] : [])]}>
      <Column alignment={alignment} spacing={spacing} style={style} modifiers={HIT_AREA}>
        {children}
      </Column>
    </Button>
  );
}
