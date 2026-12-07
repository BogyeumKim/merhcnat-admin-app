import { Host } from '@expo/ui';
import { View } from 'react-native';

import { DecorativeIcon } from './decorative-icon';
import type { DecorativeIconProps } from './decorative-icon.types';

/**
 * RN 화면 안의 장식용 아이콘. 아이콘 맵(`icons.ts`: iOS SF Symbol, Android Material XML)은 `@expo/ui` `Icon`으로만
 * 그릴 수 있어 아이콘 크기의 고정 `Host` 하나로 감싼다. `matchContents`를 쓰지 않아 측정 왕복이 없고 창 폭이 바뀌어도 크기가 같다.
 * 터치·접근성은 감싸는 RN 요소(행, 버튼)가 맡는다: 래퍼가 터치를 통과시키고 스크린 리더에서 숨긴다.
 */
export function AppIcon({ name, size = 24, color }: DecorativeIconProps & { size?: number }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}>
      <Host style={{ width: size, height: size }}>
        <DecorativeIcon name={name} size={size} color={color} />
      </Host>
    </View>
  );
}
