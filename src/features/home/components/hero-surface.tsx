import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';

import { radius, spacing, useNativeColors } from '@/shared/theme';

import { CARD_INSET } from './home-card';

const START = { x: 0, y: 0 } as const;
const END = { x: 0.7, y: 1 } as const;

/** 홈에서 유일하게 꽉 찬 색 면(SOL 포인트 카드). 로딩 자리도 같은 면이라 받은 뒤 색이 바뀌지 않는다. 위 글자는 `onAction`만 쓴다. */
export function HeroSurface({ testID, children }: { testID?: string; children: ReactNode }) {
  const colors = useNativeColors();
  return (
    <LinearGradient
      testID={testID}
      colors={[colors.heroStart, colors.heroEnd]}
      start={START}
      end={END}
      style={{ borderRadius: radius.hero, borderCurve: 'continuous', overflow: 'hidden', gap: spacing.md, paddingVertical: CARD_INSET, paddingHorizontal: CARD_INSET }}>
      {children}
    </LinearGradient>
  );
}
