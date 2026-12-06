import { View, type DimensionValue } from 'react-native';

import { radius, spacing, useNativeColors } from '@/shared/theme';

import { HomeCard, type HomeCardShape } from './home-card';
import type { HomeCardId } from '../model/home-layout';

type SkeletonSpec = { shape: HomeCardShape; minHeight: number };

/**
 * 요약을 받기 전 카드 자리(같은 `HOME_CARDS` 칸). 높이는 더미 한 벌을 채운 실제 카드와 비슷하게 둬 받은 뒤 화면이 크게 뛰지 않는다.
 * 요약에 기대지 않는 카드(바로가기)와 조건부 카드(첫 결제)는 없다: 바로가기는 로딩 중에도 실제 카드를 그린다.
 */
const SKELETONS: Partial<Record<HomeCardId, SkeletonSpec>> = {
  hero: { shape: 'hero', minHeight: 168 },
  todo: { shape: 'section', minHeight: 112 },
  settlement: { shape: 'section', minHeight: 120 },
  month: { shape: 'section', minHeight: 120 },
};

/** 제목 줄 하나 + 내용 줄 둘(정적, 반짝임 없음). */
const BARS: readonly { width: DimensionValue; height: number }[] = [
  { width: '40%', height: 18 },
  { width: '85%', height: 14 },
  { width: '60%', height: 14 },
];

/**
 * 로딩 중인 카드 하나: 카드 바탕에 `separator` 색 둥근 막대 2–3개. 장식이라 스크린 리더에서 빠지고,
 * `label`을 받은 카드(대표 카드 한 곳)만 로딩 문구를 읽는다.
 */
export function HomeSkeletonCard({ id, label }: { id: HomeCardId; label?: string }) {
  const colors = useNativeColors();
  const spec = SKELETONS[id];
  if (!spec) return null;

  return (
    <View
      testID={`home-skeleton-${id}`}
      accessible={label !== undefined}
      accessibilityLabel={label}
      importantForAccessibility={label === undefined ? 'no-hide-descendants' : 'yes'}
      accessibilityElementsHidden={label === undefined}>
      <HomeCard shape={spec.shape} gap={spacing.sm + spacing.xs} style={{ minHeight: spec.minHeight }}>
        {BARS.map((bar, index) => (
          <View
            key={index}
            style={{ width: bar.width, height: bar.height, borderRadius: radius.sm, borderCurve: 'continuous', backgroundColor: colors.separator }}
          />
        ))}
      </HomeCard>
    </View>
  );
}
