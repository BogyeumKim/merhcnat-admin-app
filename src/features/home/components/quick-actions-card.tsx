import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';

import { CardTitle, HomeCard, useToneColors, type Category } from './home-card';

const ICON_SIZE = 24;

export type QuickAction = {
  key: string;
  icon: DecorativeIconProps['name'];
  /** 타일 색조(범주 바탕 + 범주 글리프, 토스 홈 바로가기처럼). */
  category: Category;
  label: string;
  onPress: () => void;
};

/**
 * "자주 쓰는 기능" 카드: 하단 탭으로 바로 가지 않는 웹 화면 두 개(결제 요청·현금영수증)를 한 줄 두 칸으로 둔다.
 * 칸은 남는 폭을 나눠 갖고(`flexGrow`), 한 줄에 다 들어가지 않으면 다음 칸이 아래 줄로 내려간다(`flexWrap`).
 * 같은 줄의 칸 높이는 행의 기본 `alignItems: 'stretch'`가 맞춘다.
 */
export function QuickActionsCard({ items }: { items: readonly QuickAction[] }) {
  const { t } = useTranslation();

  return (
    <HomeCard gap={spacing.md}>
      <CardTitle title={t('home.quickActionsTitle')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {items.map((item) => (
          <QuickActionCell key={item.key} item={item} />
        ))}
      </View>
    </HomeCard>
  );
}

/** 칸 하나: 범주 색 옅은 바탕의 둥근 칸 전체가 버튼이다(범주 색 아이콘 + 이름, 가운데 정렬, 위쪽부터). 이름은 본문색이다. */
function QuickActionCell({ item }: { item: QuickAction }) {
  const { glyph, surface } = useToneColors(item.category);

  return (
    <AppPressable
      testID={`home-quick-${item.key}`}
      label={item.label}
      onPress={item.onPress}
      style={{
        flexGrow: 1,
        alignItems: 'center',
        gap: spacing.xs,
        paddingVertical: spacing.sm + spacing.xs,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        backgroundColor: surface,
        overflow: 'hidden',
      }}>
      <AppIcon name={item.icon} size={ICON_SIZE} color={glyph} />
      <AppText variant="subhead" center>
        {item.label}
      </AppText>
    </AppPressable>
  );
}
