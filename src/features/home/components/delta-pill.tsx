import { View } from 'react-native';

import { radius, spacing, useInlineIconSize, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

/** 앞선 같은 기간과의 비교 한 줄. `direction`이 없으면(불러오지 못함) 화살표도 없다. */
export type Delta = { direction?: 'up' | 'down' | 'same'; shown: string; spoken: string };

const ARROWS = { up: icons.trendUp, down: icons.trendDown } as const;

/** 비교 알약: 화살표 + 문구. 대표 카드(`onHero`)는 어두운 막 위 흰 글자, 다른 카드는 늘었으면 초록, 그 밖은 중립(빨강은 위험·주요 버튼 전용). */
export function DeltaPill({ delta, onHero = false }: { delta: Delta; onHero?: boolean }) {
  const colors = useNativeColors();
  const iconSize = useInlineIconSize(14);
  const up = delta.direction === 'up';
  const glyph = onHero ? colors.onAction : up ? colors.success : colors.secondaryText;
  const surface = onHero ? colors.heroScrim : up ? colors.successSurface : colors.tonal;
  const arrow = delta.direction && delta.direction !== 'same' ? ARROWS[delta.direction] : null;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: spacing.xs,
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.sm + spacing.xxs,
        borderRadius: radius.md,
        backgroundColor: surface,
      }}>
      {arrow ? <AppIcon name={arrow} size={iconSize} color={glyph} /> : null}
      <AppText variant="fieldLabel" tone={onHero ? 'onAction' : up ? 'success' : 'secondary'} tabular style={{ flexShrink: 1 }}>
        {delta.shown}
      </AppText>
    </View>
  );
}
