import type { ReactNode } from 'react';

export type PressableRowProps = {
  onPress: () => void;
  /** 스크린 리더 이름·값("라벨, 값, 버튼"). */
  label: string;
  value?: string;
  testID?: string;
  children: ReactNode;
};
