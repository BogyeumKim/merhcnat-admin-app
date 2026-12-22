import { AppIcon } from './app-icon';
import type { EffectIconProps } from './effect-icon.types';

/** 성공·생체 순간의 아이콘(Android, 기본): 움직임은 감싸는 `StatusArt`의 등장 애니메이션이 맡는다. */
export function EffectIcon(props: EffectIconProps) {
  return <AppIcon {...props} />;
}
