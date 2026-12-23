import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing } from '@/shared/theme';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { ColorIconName } from '@/shared/ui/color-icons';
import { IconBadge } from '@/shared/ui/icon-badge';

import { CardTitle, HomeCard } from './home-card';

export type QuickMenuItem = { key: string; icon: ColorIconName; label: string; onPress: () => void };

/** 바로가기 격자(토스·SOL 전체 메뉴): 여러 색 그림 + 라벨. 모든 계정이 쓸 수 있는 웹 화면만 둔다. 늘 네 칸이고 긴 라벨은 줄바꿈된다. */
export function QuickMenuCard({ items }: { items: readonly QuickMenuItem[] }) {
  const { t } = useTranslation();

  return (
    <HomeCard shape="list" gap={0} testID="home-quick">
      <CardTitle title={t('home.quick.title')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.xs, marginHorizontal: -spacing.sm, paddingBottom: spacing.xs }}>
        {items.map((item) => (
          <AppPressable
            key={item.key}
            testID={`home-quick-${item.key}`}
            label={item.label}
            onPress={item.onPress}
            style={{
              width: '25%',
              alignItems: 'center',
              gap: spacing.sm,
              paddingVertical: spacing.sm,
              // 옆 칸 라벨과 붙어 한 문장처럼 읽히지 않게.
              paddingHorizontal: spacing.xs,
              borderRadius: radius.lg,
              overflow: 'hidden',
            }}>
            <IconBadge icon={item.icon} size={48} />
            <AppText variant="caption" center>
              {item.label}
            </AppText>
          </AppPressable>
        ))}
      </View>
    </HomeCard>
  );
}
