import type { Column } from '@expo/ui';
import type { ComponentProps, ReactNode } from 'react';

type ColumnProps = ComponentProps<typeof Column>;

export type PressableBoxProps = {
  onPress: () => void;
  /** 스크린 리더 이름(생략하면 안쪽 문구를 합쳐 읽는다)과 상태 값("펼쳐짐"). */
  label?: string;
  value?: string;
  testID?: string;
  alignment?: ColumnProps['alignment'];
  spacing?: ColumnProps['spacing'];
  /** 면(배경·모서리·패딩·폭). iOS는 버튼 안쪽 층, Android는 누름을 받는 층 그대로. */
  style?: ColumnProps['style'];
  /** 안쪽에 퍼센트 크기(`width: '100%'`)를 두지 않는다: iOS는 SwiftUI 버튼 라벨이라 풀리지 않는다. 채울 자식은 `FILL_ROW`. */
  children: ReactNode;
};
