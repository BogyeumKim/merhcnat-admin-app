import { Column, Spacer } from '@expo/ui';

import { radius } from '@/shared/theme';

import { DecorativeIcon } from './decorative-icon';
import type { DecorativeIconProps } from './decorative-icon.types';
import { useToneColors, type Tone } from './tones';

/**
 * 입력 화면 제목 위의 작은 상태 배지(`StatusHeader aboveForm`): 색을 꽉 채운 면 + 단색 글리프(큰 그림 `StatusArt`와 같은 색 규칙).
 * 메뉴·설정 행의 여러 색 그림은 `IconBadge`다. 장식이라 스크린 리더는 옆 글만 읽는다.
 */
export function IconTile({ icon, tone, size }: { icon: DecorativeIconProps['name']; tone: Tone; size: number }) {
  const { fill, onFill } = useToneColors(tone);

  return (
    <Column alignment="center" style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: fill }}>
      <Spacer flexible />
      <DecorativeIcon name={icon} size={Math.round(size * 0.52)} color={onFill} />
      <Spacer flexible />
    </Column>
  );
}
