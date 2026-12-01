import { frame } from '@expo/ui/swift-ui/modifiers';

import type { EqualHeights, EqualHeightSlot } from './equal-heights.types';

/**
 * SwiftUI 표준 패턴: `EqualHeightRow`(`fixedSize(vertical: true)` `HStack`)가 행 높이를 가장 높은 칸으로 정하고,
 * 칸·내용의 `frame(maxHeight: .infinity)`가 그 높이까지 늘어난다. 측정·상태 없이 레이아웃만으로 맞춘다.
 * `EqualHeightRow` 밖에서 쓰면 `maxHeight: .infinity`가 스크롤/시트 높이 전체로 퍼진다.
 * 칸: `FILL_ROW`(폭 균등 분배) + 세로 채움.
 */
const CELL = [frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'top' })];
/**
 * 카드·칸 면은 칸 높이의 `'100%'`(범용 퍼센트)로 채운다. 범용 `Column`은 무한 제안에 이상적 높이로 답해 안쪽 `frame(maxHeight: .infinity)`로는
 * 늘어나지 않았고, 면에 frame modifier를 주면 `style` 배경보다 바깥에 붙어 배경이 늘어나지 않는다. 퍼센트는 배경 안쪽에서 풀린다(58.0.29 `transformStyle`).
 */
const FULL_HEIGHT = { height: '100%' } as const;
const SLOT: EqualHeightSlot = { surface: undefined, surfaceStyle: FULL_HEIGHT, content: undefined, fill: true };
const RESULT: EqualHeights = { cellModifiers: CELL, slot: () => SLOT };

export function useEqualHeights(): EqualHeights {
  return RESULT;
}
