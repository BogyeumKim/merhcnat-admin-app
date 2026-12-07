import type { Column } from '@expo/ui';
import type { ComponentProps } from 'react';

type Modifiers = ComponentProps<typeof Column>['modifiers'];

/** 짝 하나(`slot(i)`)에 넘길 값. 플랫폼 파일이 필요한 값만 채운다. */
export type EqualHeightSlot = {
  /**
   * 배경을 그리는 면(카드·칸) `Column`의 modifier. 짝 중 가장 높은 것까지 늘어난다.
   * 면의 패딩·배경은 `style`로 주고, 내용은 안쪽 `Column`(`content`) 한 겹에 담는다.
   */
  surface: Modifiers;
  /** 면 `Column`의 `style`에 펼쳐 넣는 값(iOS: 칸 높이 `'100%'`). */
  surfaceStyle?: { height: '100%' };
  /** 면 안 내용 묶음 `Column`의 modifier(Android: 내용 높이 보고). */
  content: Modifiers;
  /** `NativeButton` 전용, Android: 짝 버튼 중 가장 높은 버튼에 맞춘 최소 높이(dp). */
  minHeight?: number;
  /** `NativeButton` 전용, Android: 버튼 안 라벨(내용)의 실제 높이 보고. 버튼 최소 높이와 무관한 값이라 되먹임이 없다. */
  onContentHeight?: (height: number) => void;
  /** `NativeButton` 전용, iOS: 라벨 프레임을 세로로도 채워, 행이 정한 높이까지 버튼이 늘어나게 한다. */
  fill?: boolean;
};

export type EqualHeights = {
  /** 각 칸(`Column`)의 modifier: 폭을 똑같이 나누고(`FILL_ROW`와 같은 역할) 필요하면 높이도 채운다. */
  cellModifiers: Modifiers;
  /** `index`번째 짝에 넘길 값. */
  slot: (index: number) => EqualHeightSlot;
};
