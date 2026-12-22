import { frame, layoutPriority } from '@expo/ui/swift-ui/modifiers';

import type { FillRowModifiers } from './fill-row.types';

/** SwiftUI 유연 프레임: 남는 폭을 채우고 내용은 앞쪽 정렬. 글은 고정 폭 형제(셰브런)를 남긴 폭 안에서 줄바꿈된다. */
export const FILL_ROW: FillRowModifiers = [frame({ maxWidth: Infinity, alignment: 'leading' })];

/**
 * `FitRow`의 라벨 칸: 옆 값이 먼저 자기 폭을 받고 라벨이 나머지를 채운다. 우선순위가 같으면 `HStack`이 폭을 반씩 나눠,
 * 한 줄에 들어가는 값도 두 줄로 줄바꿈됐다(점검 시각, 펼친 Duo).
 */
export const FILL_REST: FillRowModifiers = [frame({ maxWidth: Infinity, alignment: 'leading' }), layoutPriority(-1)];
