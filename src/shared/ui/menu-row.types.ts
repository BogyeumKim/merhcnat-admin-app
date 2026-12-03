import type { ReactNode } from 'react';

export type MenuRowOption = { value: string; label: string };

export type MenuRowProps = {
  /** 행 이름(스크린 리더 이름). */
  label: string;
  /** 지금 고른 항목의 이름(스크린 리더 값). */
  value: string;
  options: readonly MenuRowOption[];
  selected: string;
  onSelect: (value: string) => void;
  testID?: string;
  /** 행 안쪽 그림(라벨·값, 남는 폭). 행 컨테이너·누름·메뉴는 이 컴포넌트가 맡는다. */
  children: ReactNode;
  /** 행 끝 표시(메뉴 아이콘). Android는 메뉴를 이 요소에 붙여 값 쪽(행 끝)에서 연다. */
  accessory: ReactNode;
};
