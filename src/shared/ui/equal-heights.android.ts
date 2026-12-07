import { defaultMinSize, fillMaxWidth, onSizeChanged } from '@expo/ui/jetpack-compose/modifiers';
import { useState } from 'react';

import type { EqualHeights } from './equal-heights.types';
import { FILL_ROW } from './fill-row';
import { BUTTON_CONTENT_PADDING_VERTICAL } from './native-button-metrics';

/** 높이를 아직 모를 때. 조건부 `undefined` 대신 빈 배열을 넘긴다(`.claude/rules/expo-ui.md` Compose modifiers). */
const NO_MIN: [] = [];
/** 칸: 나란하면 `weight(1)`로 반반, 쌓이면(`FitRow` 세로) `fillMaxWidth`로 전체 폭(`weight`는 세로 스택에서 폭을 주지 않는다). */
const CELL = [...(FILL_ROW ?? []), fillMaxWidth()];

/**
 * Compose 표준 방법은 `Row(Modifier.height(IntrinsicSize.Min))` + 자식 `fillMaxHeight()`인데, @expo/ui 58.0.29는 `IntrinsicSize`를
 * `width`에만 받는다(`height`는 dp 숫자만, `matchParentSize`는 `Box` 안에서만). 그래서 각 짝 *내용*의 높이를 `onSizeChanged`로 받아,
 * 가장 큰 값을 모든 짝의 최소 높이(`defaultMinSize`)로 준다. 내용 높이는 최소 높이의 영향을 받지 않으므로(최소 높이는 바깥 면에,
 * 측정은 안쪽 내용에) 되먹임이 없고, 창 폭·글꼴·언어가 바뀌어 줄바꿈이 풀리면 다시 보고되어 작아진다.
 * - 면(`surface`): `style` 패딩은 사용자 modifier보다 바깥이라 최소 높이 = 내용 높이 그대로.
 * - 버튼(`minHeight`): Material 버튼 안 세로 패딩을 더한다.
 */
export function useEqualHeights(): EqualHeights {
  const [heights, setHeights] = useState<readonly number[]>([]);
  const tallest = Math.ceil(heights.reduce((max, h) => Math.max(max, h), 0));
  const surface = tallest > 0 ? [defaultMinSize({ minHeight: tallest })] : NO_MIN;
  const minHeight = tallest > 0 ? tallest + BUTTON_CONTENT_PADDING_VERTICAL * 2 : undefined;

  const report = (index: number) => (height: number) =>
    setHeights((prev) => {
      // 0.5dp 이하 변화는 무시한다(소수점 흔들림으로 다시 그리지 않게).
      if (Math.abs((prev[index] ?? 0) - height) <= 0.5) return prev;
      const next = [...prev];
      next[index] = height;
      return next;
    });

  return {
    cellModifiers: CELL,
    slot: (index) => ({
      surface,
      content: [onSizeChanged(({ height }) => report(index)(height))],
      minHeight,
      onContentHeight: report(index),
    }),
  };
}
