import { requireNativeView } from 'expo';
import type { PropsWithChildren } from 'react';

type FitRowProps = PropsWithChildren<{
  /** 나란히 놓을 때 자식 사이 간격. */
  spacing?: number;
  /** 위아래로 쌓을 때 자식 사이 간격. */
  stackedSpacing?: number;
  /**
   * 나란할 때 모든 자식을 같은 폭으로(짝 버튼). 한 줄에 들어가는지도 "가장 넓은 자식 × 개수 + 간격"으로 판단한다.
   * iOS는 같은 폭 스택 레이아웃, Android는 칸의 `weight(1)`(`useEqualHeights().cellModifiers`)이 같은 폭을 만든다.
   */
  equalWidths?: boolean;
}>;

/** 로컬 Expo 모듈 `modules/fit-row`(iOS SwiftUI `ViewThatFits`, Android 같은 판단의 Compose `Layout`). */
const NativeFitRow = requireNativeView<FitRowProps>('FitRow', 'FitRowView');

/**
 * 자식이 한 줄에 들어가면 나란히(세로 가운데), 들어가지 않으면 위아래로(앞쪽 정렬) 놓는 @expo/ui 행.
 * "들어간다" = 자식들의 글이 한 줄일 때의 폭 합(+ 간격)이 받은 폭 이하. 큰 글꼴·긴 언어·좁은 창에서 저절로 쌓인다(토스와 같은 동작).
 * 글꼴 배율(`isLargeText`)·창 폭으로 분기하지 않는다.
 * - 남는 폭을 채울 자식(라벨, 남은 시간 등)은 `Column modifiers={FILL_ROW}`로 감싼다: 나란할 때 뒤 자식을 끝으로 민다.
 *   짝 버튼은 `equalWidths` + `useEqualHeights().cellModifiers` 칸: 나란할 때 반반 폭·같은 높이, 쌓이면 각 칸이 전체 폭.
 * - 자식에는 퍼센트 크기(`width: '100%'`)를 쓰지 않는다(네이티브 스택이 크기를 정한다). `RNHostView` 자식 금지
 *   (두 후보가 같은 자식을 그리므로 네이티브 `View` 하나를 두 곳에 둘 수 없다).
 * - `@expo/ui` 요소이므로 `Host`(`NativeHost`/폼 셸) 안에서 쓴다. 네이티브 모듈이라 추가·변경 후 로컬 재빌드가 필요하다.
 */
export function FitRow(props: FitRowProps) {
  return <NativeFitRow {...props} />;
}
