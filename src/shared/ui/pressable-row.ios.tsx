import { Row } from '@expo/ui';
import { Button } from '@expo/ui/swift-ui';
import { accessibilityLabel, accessibilityValue, buttonStyle, contentShape, frame, shapes } from '@expo/ui/swift-ui/modifiers';

import { LIST_ROW_GAP, LIST_ROW_INSET, LIST_ROW_PADDING } from './list-row-metrics';
import type { PressableRowProps } from './pressable-row.types';

/** 행이 받은 폭을 다 채우고 빈 곳까지 탭을 받는다(`MenuRow`와 같은 조합). */
const ROW_LABEL = [frame({ maxWidth: Infinity, alignment: 'leading' }), contentShape(shapes.rectangle())];
const PADDING = { paddingVertical: LIST_ROW_PADDING, paddingHorizontal: LIST_ROW_INSET } as const;

/**
 * 누르는 목록 행(iOS): SwiftUI `Button` + plain 스타일이라 누르는 동안 시스템 하이라이트(흐려짐)가 보인다(universal `onPress`는
 * 탭 제스처뿐이라 누름 표시가 없었다). `MenuRow` iOS와 같은 방식. 버튼이라 VoiceOver가 "라벨, 값, 버튼"으로 읽는다.
 */
export function PressableRow({ onPress, label, value, testID, children }: PressableRowProps) {
  return (
    <Button
      testID={testID}
      onPress={onPress}
      modifiers={[buttonStyle('plain'), accessibilityLabel(label), ...(value ? [accessibilityValue(value)] : [])]}>
      <Row alignment="center" spacing={LIST_ROW_GAP} modifiers={ROW_LABEL} style={PADDING}>
        {children}
      </Row>
    </Button>
  );
}
