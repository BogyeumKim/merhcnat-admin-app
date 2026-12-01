import { Row } from '@expo/ui';
import { HStack } from '@expo/ui/swift-ui';
import { fixedSize } from '@expo/ui/swift-ui/modifiers';

import type { EqualHeightRowProps } from './equal-height-row.types';

/**
 * SwiftUI 표준 패턴: `fixedSize(vertical: true)`인 SwiftUI `HStack`은 높이를 자식 이상적 높이 중 최댓값으로 정하고,
 * 배치할 때 그 높이를 자식에게 제안한다. 그래서 칸의 `frame(maxHeight: .infinity)`가 가장 높은 칸까지 늘어난다.
 * 범용 `Row`(58.0.29 `ParentAwareHStackLayout`)는 받은 세로 제안(fixedSize 아래에서는 nil)을 그대로 넘겨 칸이 늘어나지 않았다
 * (접힌 iPhone Duo 실측). 그래서 범용 `Row`를 SwiftUI `HStack` 한 겹으로 감싼다: 칸 안의 `'100%'` 폭은 범용 `Row`가 계속 풀어준다.
 */
const ROW = [fixedSize({ vertical: true })];
const FULL_WIDTH = { width: '100%' } as const;

export function EqualHeightRow({ spacing, children }: EqualHeightRowProps) {
  return (
    <HStack spacing={0} alignment="top" modifiers={ROW}>
      <Row spacing={spacing} style={FULL_WIDTH}>
        {children}
      </Row>
    </HStack>
  );
}
