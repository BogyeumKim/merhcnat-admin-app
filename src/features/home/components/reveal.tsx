import type { PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { EASE_OUT } from '@/shared/ui/motion';

const TIMING = { animationDuration: '280ms', animationTimingFunction: EASE_OUT } as const;
/** 세로 막대는 바닥에서, 가로 막대는 왼쪽에서 자란다. transform·opacity만 바꿔 배치 계산이 없다. */
const GROW = {
  y: { ...TIMING, animationName: { from: { opacity: 0, transform: [{ scaleY: 0.6 }] } } },
  x: { ...TIMING, animationName: { from: { opacity: 0, transform: [{ scaleX: 0.6 }] } } },
} as const;
const ORIGIN = { y: 'bottom', x: 'left' } as const;

/** 차트가 처음 나타날 때 한 번 자란다. 홈이 이미 한 번 보였거나(`animate` false, 접었다 펴기) "동작 줄이기"면 바로 보인다. */
export function Reveal({ axis, animate, style, children }: PropsWithChildren<{ axis: 'x' | 'y'; animate: boolean; style?: StyleProp<ViewStyle> }>) {
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View style={[{ transformOrigin: ORIGIN[axis] }, animate && !reduceMotion ? GROW[axis] : null, style]}>{children}</Animated.View>
  );
}
