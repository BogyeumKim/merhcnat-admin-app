import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CANVAS_GAP } from '@/shared/ui/tab-screen';

type HomeColumnsProps = {
  columns: number;
  start: ReactNode;
  end: ReactNode;
  /** 마지막 조용한 블록(약관·버전). 늘 `end` 바로 뒤: 한 칸이면 맨 아래, 두 칸이면 오른쪽 칸 끝. */
  footer?: ReactNode;
};

/**
 * 홈 카드 배치. 한 칸(폰, 손쉬운 사용 글꼴)이면 `start` → `end` → `footer`를 이어 쌓고,
 * 두 칸(넓은 창, `useWindowLayout().dashboardColumns`)이면 `start`를 왼쪽 칸, `end` + `footer`를 오른쪽 칸에 쌓는다.
 * 칸은 `flex: 1`로 부모 폭을 똑같이 나누고(창 폭으로 계산하지 않음) 높이는 맞추지 않는다(`alignItems: 'flex-start'`).
 * `footer`를 두 칸 아래 전체 폭에 두면 긴 칸 아래에 붙어 짧은 칸 쪽에 빈 띠가 생기므로 오른쪽 칸 안에 둔다(재지 않고 배치로만 정함).
 * 폰의 카드 순서(= start + end + footer)와 두 칸의 읽는 순서(왼쪽 칸 먼저)가 같다.
 */
export function LegacyHomeColumns({ columns, start, end, footer }: HomeColumnsProps) {
  if (columns === 1) {
    return (
      <View style={{ gap: CANVAS_GAP }}>
        {start}
        {end}
        {footer}
      </View>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: CANVAS_GAP }}>
      <View style={{ flex: 1, gap: CANVAS_GAP }}>{start}</View>
      <View style={{ flex: 1, gap: CANVAS_GAP }}>
        {end}
        {footer}
      </View>
    </View>
  );
}
