import { Image } from '@expo/ui/swift-ui';
import { accessibilityHidden, frame, renderingMode, resizable } from '@expo/ui/swift-ui/modifiers';

import type { DecorativeIconProps } from './decorative-icon.types';

/** template: 그림의 투명도만 쓰고 색은 `color`로 입힌다. 뜻은 옆 문구나 감싸는 버튼의 라벨이 전하므로 VoiceOver에서 뺀다. */
const BASE = [renderingMode('template'), resizable(), accessibilityHidden(true)];

/** 장식용 아이콘 (iOS). 옆 문구가 뜻을 전하는 아이콘에 쓴다. 아이콘만 있는 버튼은 `IconButton`. */
export function DecorativeIcon({ name, size = 24, color }: DecorativeIconProps) {
  return <Image uiImage={name as string} color={color} modifiers={[...BASE, frame({ width: size, height: size })]} />;
}
