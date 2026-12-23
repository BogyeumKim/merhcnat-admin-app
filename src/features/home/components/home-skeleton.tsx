import { View, type DimensionValue } from 'react-native';

import { radius, spacing, useNativeColors } from '@/shared/theme';

import { HeroSurface } from './hero-surface';
import { HomeCard } from './home-card';
import type { HomeCardId } from '../model/home-layout';

/**
 * 요약을 받기 전 카드 자리(같은 `HOME_CARDS` 칸)의 안쪽 높이. 실제 카드와 비슷하게 둬 받은 뒤 화면이 크게 뛰지 않는다.
 * 요약에 기대지 않는 카드(바로가기·공지)는 없다: 로딩 중에도 실제 카드를 그린다.
 */
const CONTENT_HEIGHTS: Partial<Record<HomeCardId, number>> = { hero: 268, todo: 140, settlement: 172, month: 168, hours: 374 };

/** 제목 줄 하나 + 내용 줄 둘(정적, 반짝임 없음). */
const BARS: readonly { width: DimensionValue; height: number }[] = [
  { width: '40%', height: 18 },
  { width: '85%', height: 14 },
  { width: '60%', height: 14 },
];

/**
 * 로딩 중인 카드 하나: 카드 바탕에 둥근 막대 셋. 장식이라 스크린 리더에서 빠지고,
 * `label`을 받은 카드(대표 카드 한 곳)만 로딩 문구를 읽는다.
 */
export function HomeSkeletonCard({ id, label }: { id: HomeCardId; label?: string }) {
  const colors = useNativeColors();
  const hero = id === 'hero';
  const bars = (
    <View style={{ minHeight: CONTENT_HEIGHTS[id], gap: spacing.sm + spacing.xs }}>
      {BARS.map((bar, index) => (
        <View
          key={index}
          style={{
            width: bar.width,
            height: bar.height,
            borderRadius: radius.sm,
            borderCurve: 'continuous',
            backgroundColor: hero ? colors.heroScrim : colors.separator,
          }}
        />
      ))}
    </View>
  );

  return (
    <View
      testID={`home-skeleton-${id}`}
      accessible={label !== undefined}
      accessibilityLabel={label}
      importantForAccessibility={label === undefined ? 'no-hide-descendants' : 'yes'}
      accessibilityElementsHidden={label === undefined}>
      {hero ? <HeroSurface>{bars}</HeroSurface> : <HomeCard>{bars}</HomeCard>}
    </View>
  );
}
