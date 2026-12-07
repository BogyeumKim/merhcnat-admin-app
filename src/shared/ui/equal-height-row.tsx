import { Row } from '@expo/ui';

import type { EqualHeightRowProps } from './equal-height-row.types';

const FULL_WIDTH = { width: '100%' } as const;

/**
 * 높이를 같게 맞출 짝(`useEqualHeights`)을 나란히 담는 행. 칸은 `cellModifiers`를 준 `Column`이다.
 * Android(이 기본 파일)는 범용 `Row` 그대로다: 높이 맞춤은 짝의 `slot`(측정한 최소 높이)이 한다.
 */
export function EqualHeightRow({ spacing, children }: EqualHeightRowProps) {
  return (
    <Row spacing={spacing} style={FULL_WIDTH}>
      {children}
    </Row>
  );
}
