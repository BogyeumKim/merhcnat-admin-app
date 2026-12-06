import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';
import { icons } from '@/shared/ui/icons';
import { DISCLOSURE_SIZE } from '@/shared/ui/list-row-metrics';

import { CardTitle, HomeCard, IconBadge, ROW_PADDING, RowDivider, type Category } from './home-card';

export type Shortcut = {
  key: string;
  icon: DecorativeIconProps['name'];
  /** 배지 범주 색(`colors.ts` `category*`). */
  category: Category;
  title: string;
  /** 회색 한 줄 설명. */
  body?: string;
  /** 오른쪽 작은 이름표(부가세 "D-50"): 보이는 글자와 스크린 리더 문장. */
  badge?: { shown: string; spoken: string };
  /** 없으면 누를 수 없는 안내 행(쉐브론 없음). */
  onPress?: () => void;
};

/**
 * "바로가기" 카드(토스 홈 바로가기 목록): 행마다 범주 색 배지 + 제목 + 회색 한 줄 설명 + 쉐브론.
 * 결제 요청·현금영수증(웹 거래 탭 화면), 선지급 신청(모든 계정, 2026-11-30 결정), 부가세 신고 기한(D-day 이름표)을 한 카드에 모은다.
 * 행 전체가 버튼이고, 스크린 리더는 "제목, 설명, 이름표"를 한 요소로 읽는다.
 */
export function ShortcutsCard({ items }: { items: readonly Shortcut[] }) {
  const { t } = useTranslation();

  return (
    <HomeCard shape="list" gap={0} testID="home-shortcuts">
      <CardTitle title={t('home.shortcutsTitle')} />
      {items.map((item) => (
        <Fragment key={item.key}>
          <RowDivider />
          <ShortcutRow item={item} />
        </Fragment>
      ))}
    </HomeCard>
  );
}

function ShortcutRow({ item }: { item: Shortcut }) {
  const colors = useNativeColors();
  const label = [item.title, item.body, item.badge?.spoken].filter(Boolean).join(', ');
  const content = (
    <>
      <IconBadge icon={item.icon} tone={item.category} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="body">{item.title}</AppText>
        {item.body ? (
          <AppText variant="subhead" tone="secondary" tabular>
            {item.body}
          </AppText>
        ) : null}
      </View>
      {item.badge ? (
        <View
          style={{
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xxs,
            borderRadius: radius.sm,
            borderCurve: 'continuous',
            backgroundColor: colors.tonal,
          }}>
          <AppText testID={`home-shortcut-${item.key}-badge`} variant="fieldLabel" tabular>
            {item.badge.shown}
          </AppText>
        </View>
      ) : null}
      {item.onPress ? <AppIcon name={icons.chevronRight} size={DISCLOSURE_SIZE} color={colors.secondaryText} /> : null}
    </>
  );
  const row = { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs, paddingVertical: ROW_PADDING } as const;

  return item.onPress ? (
    <AppPressable testID={`home-shortcut-${item.key}`} label={label} onPress={item.onPress} highlight style={row}>
      {content}
    </AppPressable>
  ) : (
    <View testID={`home-shortcut-${item.key}`} accessible accessibilityLabel={label} style={row}>
      {content}
    </View>
  );
}
