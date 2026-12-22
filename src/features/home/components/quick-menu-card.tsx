import { useState } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useWindowLayout } from '@/shared/theme';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';

import { CardTitle, HomeCard, IconBadge, type IconTone } from './home-card';
import { gridColumns } from '../model/charts';

export type QuickMenuItem = { key: string; icon: DecorativeIconProps['name']; tone: IconTone; label: string; onPress: () => void };

/** 칸 하나의 최소 폭(라벨 네다섯 글자). 큰 글꼴에서는 배율만큼 넓어져 4 → 2칸, 그보다 좁으면 한 줄에 하나인 목록이 된다. */
const MIN_CELL = 60;
const COLUMNS = [4, 2] as const;

/** 바로가기 격자(토스·SOL 전체 메뉴): 범주 색 배지 + 라벨. 모든 계정이 쓸 수 있는 웹 화면만 둔다. */
export function QuickMenuCard({ items }: { items: readonly QuickMenuItem[] }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowLayout();
  const [width, setWidth] = useState(0);
  const columns = width > 0 ? gridColumns(COLUMNS, width, MIN_CELL * fontScale) : COLUMNS[0];
  const list = columns === 1;

  return (
    <HomeCard shape="list" gap={0} testID="home-quick">
      <CardTitle title={t('home.quick.title')} />
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.xs, marginHorizontal: -spacing.sm, paddingBottom: spacing.xs }}>
        {items.map((item) => (
          <AppPressable
            key={item.key}
            testID={`home-quick-${item.key}`}
            label={item.label}
            onPress={item.onPress}
            style={{
              width: `${100 / columns}%`,
              flexDirection: list ? 'row' : 'column',
              alignItems: 'center',
              gap: spacing.sm,
              padding: list ? spacing.sm : 0,
              paddingVertical: spacing.sm,
              borderRadius: radius.lg,
              overflow: 'hidden',
            }}>
            <IconBadge icon={item.icon} tone={item.tone} size="lg" />
            <AppText variant="caption" center={!list} style={list ? { flex: 1 } : undefined}>
              {item.label}
            </AppText>
          </AppPressable>
        ))}
      </View>
    </HomeCard>
  );
}
