import { Icon } from '@expo/ui';
import { Button } from '@expo/ui/swift-ui';
import { accessibilityLabel, buttonStyle, contentShape, font, shapes } from '@expo/ui/swift-ui/modifiers';

import { ICON_BUTTON_TARGET, type IconButtonProps } from './icon-button.types';

/** 투명한 여백까지 누를 수 있게: 없으면 44pt frame 안에서도 글리프 픽셀만 탭에 반응한다. */
const HIT_AREA = contentShape(shapes.rectangle());
const TARGET = { width: ICON_BUTTON_TARGET, height: ICON_BUTTON_TARGET } as const;

/**
 * 아이콘 전용 버튼 (iOS): SwiftUI `Button` + plain 스타일이라 누르는 동안 흐려진다(`PressableRow`와 같은 방식).
 * `@expo/ui` 58의 iOS `Icon`은 `accessibilityLabel` prop을 무시하므로(설치본 소스 확인) VoiceOver 라벨은 버튼 modifier로 준다(버튼 trait는 `Button`이 준다).
 * 44pt 고정 frame이 터치 영역이며 글리프는 가운데에 온다.
 */
export function IconButton({ icon, label, onPress, size = 24, color, weight, testID }: IconButtonProps) {
  // 굵기는 `font` modifier로 주되 size도 같이 넣는다: `@expo/ui` Image는 modifiers에 `font`가 있으면 `size` prop을
  //  버리고(swift-ui/Image transformNativeProps), size 없는 FontModifier는 `.system(size: 17)`이 된다(FontModifier.swift).
  return (
    <Button testID={testID} onPress={onPress} modifiers={[buttonStyle('plain'), accessibilityLabel(label)]}>
      <Icon name={icon} size={size} color={color} modifiers={weight ? [font({ weight, size }), HIT_AREA] : [HIT_AREA]} style={TARGET} />
    </Button>
  );
}
