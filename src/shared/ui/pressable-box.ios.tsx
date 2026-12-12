import { Button, Column } from '@expo/ui';
import { accessibilityLabel, accessibilityValue, contentShape, frame, shapes } from '@expo/ui/swift-ui/modifiers';

import type { PressableBoxProps } from './pressable-box.types';

type Alignment = NonNullable<PressableBoxProps['alignment']>;

/**
 * 라벨이 버튼이 받은 폭을 다 채운다(`NativeButton`의 `FILL_WIDTH`와 같은 방식).
 * SwiftUI `Button` 라벨 안에서는 universal 퍼센트가 풀리지 않는다: 버튼(expo 뷰)이 안쪽의 퍼센트 부모 표시를 끊어
 * (`UniversalPercentageParentBoundary`) 라벨의 `width: '100%'`가 내용 폭으로 남았다(Duo 인증 수단 시트에서 카드마다 폭이 달랐음).
 */
const LABEL_FILL: Record<Alignment, ReturnType<typeof frame>> = {
  start: frame({ maxWidth: Infinity, alignment: 'leading' }),
  center: frame({ maxWidth: Infinity, alignment: 'center' }),
  end: frame({ maxWidth: Infinity, alignment: 'trailing' }),
};
/** 배경 없는 면(펼침 행)의 빈 곳까지 탭을 받는다: plain 버튼은 라벨의 그려진 곳만 누름으로 본다. */
const HIT_AREA = contentShape(shapes.rectangle());

/**
 * 누르는 면(iOS): universal `Button`(text = SwiftUI plain 스타일)이라 누르는 동안 시스템 하이라이트(흐려짐)가 보인다(universal `onPress`는
 * 탭 제스처뿐이라 누름 표시가 없었다, `PressableRow`와 같은 방식). 버튼이라 VoiceOver가 안쪽 문구를 합쳐 "…, 버튼"으로 읽는다.
 * 면 스타일(폭·패딩·배경·모서리)은 버튼 자신에 준다: 버튼은 부모 universal 스택의 자식이라 `width: '100%'`가 풀린다.
 */
export function PressableBox({ onPress, label, value, testID, alignment = 'start', spacing, style, children }: PressableBoxProps) {
  return (
    <Button
      variant="text"
      testID={testID}
      onPress={onPress}
      style={style}
      modifiers={[...(label ? [accessibilityLabel(label)] : []), ...(value ? [accessibilityValue(value)] : [])]}>
      <Column alignment={alignment} spacing={spacing} modifiers={[LABEL_FILL[alignment], HIT_AREA]}>
        {children}
      </Column>
    </Button>
  );
}
