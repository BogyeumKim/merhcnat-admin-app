import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';

import { CANVAS_GAP } from '@/shared/ui/tab-screen';

import { HOME_CARDS, type HomeCardId, type HomePane } from '../model/home-layout';

type HomeColumnsProps = {
  /** `useWindowLayout().dashboardColumns`(1 또는 2). */
  columns: number;
  /** 두 칸의 폭 비율(`HOME_PANE_FLEX[widthClass]`). */
  paneFlex: Record<HomePane, number>;
  /** 카드 id별 내용. 그리지 않을 카드(요약 전, 조건부 카드)는 `null`. */
  cards: Record<HomeCardId, ReactNode>;
  /** 마지막 조용한 블록(약관·버전). 한 칸이면 맨 아래, 두 칸이면 좁은 칸 끝. */
  footer?: ReactNode;
};

/**
 * 홈 카드 배치. 배치 규칙은 `HOME_CARDS`(데이터) 하나이고 여기서는 그대로 그린다:
 * 한 칸이면 표 순서대로 쌓고, 두 칸이면 `pane`별로 넓은 칸·좁은 칸에 표 순서대로 쌓는다.
 * 칸은 `paneFlex` 비율(배치 데이터)로 부모 폭을 나누고(창 폭으로 계산하지 않음) 높이는 맞추지 않는다(`alignItems: 'flex-start'`).
 * 약관은 좁은 칸 끝에 둔다: 두 칸 아래 전체 폭에 두면 긴 칸 밑에 붙어 짧은 칸 쪽에 빈 띠가 생긴다(재지 않고 배치로만 정함).
 */
export function HomeColumns({ columns, paneFlex, cards, footer }: HomeColumnsProps) {
  const stack = (pane?: HomePane) =>
    HOME_CARDS.filter((card) => pane === undefined || card.pane === pane).map((card) => (
      <Fragment key={card.id}>{cards[card.id]}</Fragment>
    ));

  if (columns === 1) {
    return (
      <View style={{ gap: CANVAS_GAP }}>
        {stack()}
        {footer}
      </View>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: CANVAS_GAP }}>
      <View style={{ flex: paneFlex.main, gap: CANVAS_GAP }}>{stack('main')}</View>
      <View style={{ flex: paneFlex.side, gap: CANVAS_GAP }}>
        {stack('side')}
        {footer}
      </View>
    </View>
  );
}
