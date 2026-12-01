import { Column, Icon } from '@expo/ui';
import type { ComponentProps } from 'react';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { EqualHeightRow } from '@/shared/ui/equal-height-row';
import { useEqualHeights } from '@/shared/ui/equal-heights';
import type { EqualHeightSlot } from '@/shared/ui/equal-heights.types';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { CardTitle, HomeCard } from './legacy-home-card';

const FULL_WIDTH = { width: '100%' } as const;
const ICON_SIZE = 24;
/**
 * 아이콘 고정 정사각형 프레임. SF Symbol은 글리프마다 고유 높이가 달라(`paperplane`이 약 4pt 큼) 프레임이 없으면
 * 한 줄의 두 칸 높이가 달랐다(Duo 실측). Material Symbols는 모두 24라 Android는 그대로다(`PasswordToggle`과 같은 방식).
 */
const ICON_FRAME = { width: ICON_SIZE, height: ICON_SIZE } as const;

export type QuickAction = {
  key: string;
  icon: ComponentProps<typeof Icon>['name'];
  label: string;
  onPress: () => void;
};

/**
 * "자주 쓰는 기능" 카드: 하단 탭으로 바로 가지 않는 웹 화면 두 개(결제 요청·현금영수증)를 한 줄 두 칸으로 둔다.
 * 거래내역·정산내역은 하단 탭과 같은 곳이라 두지 않는다. 모든 계정에 같은 칸을 보이고, 쓸 수 없는 메뉴는 도착한 웹 화면이 배지·이유 시트로 알린다.
 * 칸은 카드 폭을 반씩 나누고 높이를 같게 맞춘다(`useEqualHeights`: 한쪽 이름만 두 줄이 되어도 짧은 칸이 늘어난다).
 * 손쉬운 사용 글꼴(`isLargeText`)에서는 위아래로 쌓는다(`SupportContactButtons`와 같은 규칙).
 */
export function QuickActionsCard({ items }: { items: readonly QuickAction[] }) {
  const { t } = useTranslation();
  const { isLargeText } = useWindowLayout();
  const equal = useEqualHeights();
  const cells = items.map((item, index) => (
    <Column key={item.key} modifiers={isLargeText ? undefined : equal.cellModifiers} style={isLargeText ? FULL_WIDTH : undefined}>
      <QuickActionCell item={item} equalHeight={isLargeText ? undefined : equal.slot(index)} />
    </Column>
  ));

  return (
    <HomeCard gap={spacing.md}>
      <CardTitle title={t('home.quickActionsTitle')} />
      {isLargeText ? (
        <Column spacing={spacing.sm} style={FULL_WIDTH}>
          {cells}
        </Column>
      ) : (
        <EqualHeightRow spacing={spacing.sm}>{cells}</EqualHeightRow>
      )}
    </HomeCard>
  );
}

/**
 * 칸 하나: 옅은 바탕의 둥근 칸 전체가 버튼이다(아이콘 + 이름, 가운데 정렬). 칸 폭은 바깥 래퍼가 정한다.
 * 면(패딩·바탕)과 내용 두 겹: 짝 높이 맞춤(`equalHeight`)은 면이 늘어나고 아이콘·이름은 위쪽에 남아 두 칸의 아이콘 줄이 맞는다.
 */
function QuickActionCell({ item, equalHeight }: { item: QuickAction; equalHeight?: EqualHeightSlot }) {
  const colors = useNativeColors();

  return (
    <Column
      testID={`home-quick-${item.key}`}
      onPress={item.onPress}
      modifiers={[...(pressableA11y(item.label) ?? []), ...(equalHeight?.surface ?? [])]}
      style={{
        width: '100%',
        ...equalHeight?.surfaceStyle,
        paddingVertical: spacing.sm + spacing.xs,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.tonal,
      }}>
      <Column alignment="center" spacing={spacing.xs} modifiers={equalHeight?.content} style={FULL_WIDTH}>
        <Icon name={item.icon} size={ICON_SIZE} color={colors.actionText} style={ICON_FRAME} />
        <NativeText variant="subhead" center>
          {item.label}
        </NativeText>
      </Column>
    </Column>
  );
}
