import { Column, Spacer } from '@expo/ui';

import { radius } from '@/shared/theme';

import { DecorativeIcon } from './decorative-icon';
import type { DecorativeIconProps } from './decorative-icon.types';
import { useToneColors, type Tone } from './tones';

/** 설정·도움말 행 앞 배지. */
export const ICON_TILE = 36;

type IconTileProps = {
  icon: DecorativeIconProps['name'];
  tone: Tone;
  size?: number;
  /** 같은 색조의 옅은 배경(`wash`) 위: 색을 꽉 채워야 보인다. */
  solid?: boolean;
};

/**
 * `@expo/ui` 행 앞의 범주 색 아이콘 배지(옅은 바탕 + 색 글리프, 토스·SOL 설정 목록). 홈의 RN `IconBadge`와 같은 모양이다.
 * 고정 정사각형이라 폭이 다른 글리프도 한 세로줄에 맞는다. 장식이라 스크린 리더는 옆 라벨만 읽는다.
 */
export function IconTile({ icon, tone, size = ICON_TILE, solid = false }: IconTileProps) {
  const { glyph, surface, fill, onFill } = useToneColors(tone);

  return (
    <Column alignment="center" style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: solid ? fill : surface }}>
      <Spacer flexible />
      <DecorativeIcon name={icon} size={Math.round(size * 0.52)} color={solid ? onFill : glyph} />
      <Spacer flexible />
    </Column>
  );
}
