import { Image } from 'expo-image';
import { View } from 'react-native';

import { radius, useNativeColors } from '@/shared/theme';

import { colorIcons, type ColorIconName } from './color-icons';

/** 타일 크기: 목록 행 36 = 그림 24 + 사방 6, 격자·배너 48 = 28 + 10, 설정 계정 카드 52 = 32 + 10. */
const BADGES = {
  md: { icon: 24, tile: 36, borderRadius: radius.md },
  lg: { icon: 28, tile: 48, borderRadius: radius.lg },
  xl: { icon: 32, tile: 52, borderRadius: radius.lg },
} as const;

/**
 * 둥근 아이콘 타일(할 일 행·상단 이름표 `md`, 바로가기·배너 `lg`). 같은 크기라 여러 카드의 타일이 한 세로줄에 맞는다.
 * 여러 색 그림 + 늘 같은 무채색 바탕(토스·SOL 전체 메뉴): 색은 그림이 맡는다. `onWash`는 색 바탕(공지 배너) 위의 흰 타일.
 * 장식이라 뜻은 옆 글자가 전한다(스크린 리더에서 숨긴다).
 */
export function IconBadge({ icon, size = 'md', onWash = false }: { icon: ColorIconName; size?: keyof typeof BADGES; onWash?: boolean }) {
  const colors = useNativeColors();
  const badge = BADGES[size];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: badge.tile,
        height: badge.tile,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: badge.borderRadius,
        borderCurve: 'continuous',
        backgroundColor: onWash ? colors.card : colors.tonal,
      }}>
      <Image source={colorIcons[icon]} contentFit="contain" style={{ width: badge.icon, height: badge.icon }} />
    </View>
  );
}
