import { Column, Row } from '@expo/ui';
import type { ReactNode } from 'react';

import { FILL_ROW } from '@/shared/ui/fill-row';
import { CANVAS_GAP } from '@/shared/ui/tab-screen';

/**
 * 홈 카드 배치. 한 칸(폰, 손쉬운 사용 글꼴)이면 `start` 다음 `end`를 그대로 이어 쌓고,
 * 두 칸(넓은 창, `useWindowLayout().dashboardColumns`)이면 `start`를 왼쪽 칸, `end`를 오른쪽 칸에 각각 위에서부터 쌓는다.
 * 칸 폭은 계산하지 않고 `FILL_ROW`로 부모 폭을 똑같이 나눈다(Shopify 대시보드의 같은 폭 두 칸). 카드 높이를 맞추지 않는다.
 * 폰의 카드 순서(= start + end)와 두 칸의 읽는 순서(왼쪽 칸 먼저)가 같다.
 */
export function HomeColumns({ columns, start, end }: { columns: number; start: ReactNode; end: ReactNode }) {
  if (columns === 1) {
    return (
      <>
        {start}
        {end}
      </>
    );
  }

  return (
    <Row alignment="start" spacing={CANVAS_GAP} style={{ width: '100%' }}>
      <Column spacing={CANVAS_GAP} modifiers={FILL_ROW}>
        {start}
      </Column>
      <Column spacing={CANVAS_GAP} modifiers={FILL_ROW}>
        {end}
      </Column>
    </Row>
  );
}
