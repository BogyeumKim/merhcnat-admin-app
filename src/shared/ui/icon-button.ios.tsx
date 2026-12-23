import { Column } from '@expo/ui';
import { Button } from '@expo/ui/swift-ui';
import { accessibilityLabel, buttonStyle, contentShape, frame, shapes } from '@expo/ui/swift-ui/modifiers';

import { DecorativeIcon } from './decorative-icon';
import { ICON_BUTTON_TARGET, type IconButtonProps } from './icon-button.types';

/** 44pt 고정 터치 영역, 글리프는 가운데. `contentShape`가 없으면 그 안에서도 글리프 픽셀만 탭에 반응한다. */
const TARGET = [
  frame({ width: ICON_BUTTON_TARGET, height: ICON_BUTTON_TARGET, alignment: 'center' }),
  contentShape(shapes.rectangle()),
];

/**
 * 아이콘 전용 버튼 (iOS): SwiftUI `Button` + plain 스타일이라 누르는 동안 흐려진다(`PressableRow`와 같은 방식).
 * VoiceOver 라벨은 버튼 modifier로 준다(버튼 trait는 `Button`이 준다).
 */
export function IconButton({ icon, label, onPress, size = 24, color, testID }: IconButtonProps) {
  return (
    <Button testID={testID} onPress={onPress} modifiers={[buttonStyle('plain'), accessibilityLabel(label)]}>
      <Column modifiers={TARGET}>
        <DecorativeIcon name={icon} size={size} color={color} />
      </Column>
    </Button>
  );
}
