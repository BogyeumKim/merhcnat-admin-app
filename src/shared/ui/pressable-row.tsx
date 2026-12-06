import { Column, Row } from '@expo/ui';

import { LIST_ROW_GAP, LIST_ROW_INSET, LIST_ROW_PADDING } from './list-row-metrics';
import { pressableA11y } from './pressable-a11y';
import type { PressableRowProps } from './pressable-row.types';

const OUTER = { width: '100%' } as const;
const INNER = { width: '100%', paddingVertical: LIST_ROW_PADDING, paddingHorizontal: LIST_ROW_INSET } as const;

/**
 * 누르는 목록 행(Android, 기본). 누름(`clickable`)은 바깥 층, 여백은 안쪽 층에 둔다: universal 스타일은 패딩 뒤에 `clickable`을 붙여,
 * 한 층에 두면 M3 리플이 여백 안쪽에만 그려졌다. 바깥 층이 그룹 폭을 다 채워 리플이 행 전체 폭이다(그룹 모서리에서 잘림).
 */
export function PressableRow({ onPress, label, value, testID, children }: PressableRowProps) {
  return (
    <Column testID={testID} onPress={onPress} modifiers={pressableA11y(label, value)} style={OUTER}>
      <Row alignment="center" spacing={LIST_ROW_GAP} style={INNER}>
        {children}
      </Row>
    </Column>
  );
}
