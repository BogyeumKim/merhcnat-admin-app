import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CANVAS_GAP } from '@/shared/ui/tab-screen';

/**
 * 홈 카드 배치. 한 칸(폰, 손쉬운 사용 글꼴)이면 `start` 다음 `end`를 이어 쌓고,
 * 두 칸(넓은 창, `useWindowLayout().dashboardColumns`)이면 `start`를 왼쪽 칸, `end`를 오른쪽 칸에 쌓는다.
 * 칸은 `flex: 1`로 부모 폭을 똑같이 나누고(창 폭으로 계산하지 않음) 높이는 맞추지 않는다(`alignItems: 'flex-start'`).
 * 폰의 카드 순서(= start + end)와 두 칸의 읽는 순서(왼쪽 칸 먼저)가 같다.
 */
export function HomeColumns({ columns, start, end }: { columns: number; start: ReactNode; end: ReactNode }) {
  if (columns === 1) {
    return (
      <View style={{ gap: CANVAS_GAP }}>
        {start}
        {end}
      </View>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: CANVAS_GAP }}>
      <View style={{ flex: 1, gap: CANVAS_GAP }}>{start}</View>
      <View style={{ flex: 1, gap: CANVAS_GAP }}>{end}</View>
    </View>
  );
}
