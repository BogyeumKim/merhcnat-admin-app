import { useEffect, useState, type PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { EASE_OUT } from './motion';

const FADE_MS = 200;
const FADE = { transitionProperty: 'opacity', transitionDuration: FADE_MS, transitionTimingFunction: EASE_OUT } as const;

/**
 * 로딩 덮개: `visible`이 꺼지면 아래 내용 위에서 옅어진 뒤 트리에서 빠진다(내용이 이미 그려져 있을 때만 쓴다. 같은 순간에 새로 그리면 Android에서 빈 화면이 보인다).
 * 사라지는 동안 터치를 받지 않고 스크린 리더에서 빠진다. "동작 줄이기"면 바로 사라진다.
 * Reanimated `exiting`을 쓰지 않는다: 설치된 4.7.1에 Android 문제가 있다(4.7.2에서 수정).
 */
export function FadeCover({ visible, style, children }: PropsWithChildren<{ visible: boolean; style?: StyleProp<ViewStyle> }>) {
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) return undefined;
    const timer = setTimeout(() => setMounted(false), FADE_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible && (!mounted || reduceMotion)) return null;
  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[style, FADE, { opacity: visible ? 1 : 0 }]}>
      {children}
    </Animated.View>
  );
}
