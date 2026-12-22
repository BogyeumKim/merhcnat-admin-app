import { SymbolView, type AnimationSpec, type SFSymbol } from 'expo-symbols';
import { useReducedMotion } from 'react-native-reanimated';

import type { EffectIconProps } from './effect-icon.types';

/** 한 번만 튄다(반복 없음). */
const BOUNCE: AnimationSpec = { effect: { type: 'bounce', direction: 'up' } };

/** 성공·생체 순간의 아이콘(iOS): 나타날 때 SF Symbols bounce 효과를 한 번 준다. "동작 줄이기"면 정지 그림. */
export function EffectIcon({ name, size, color }: EffectIconProps) {
  const reduced = useReducedMotion();
  // iOS에서 `icons.<이름>`은 SF Symbol 이름 문자열이다(`Icon.select`).
  return <SymbolView name={name as SFSymbol} size={size} tintColor={color} resizeMode="scaleAspectFit" animationSpec={reduced ? undefined : BOUNCE} />;
}
