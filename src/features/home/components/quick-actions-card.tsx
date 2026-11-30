import { Column, Icon, Row } from '@expo/ui';
import type { ComponentProps } from 'react';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { CardTitle, HomeCard } from './home-card';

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
 * 칸은 `FILL_ROW`로 카드 폭을 반씩 나누고, 손쉬운 사용 글꼴(`isLargeText`)에서는 위아래로 쌓는다(`SupportContactButtons`와 같은 규칙).
 */
export function QuickActionsCard({ items }: { items: readonly QuickAction[] }) {
  const { t } = useTranslation();
  const { isLargeText } = useWindowLayout();
  const Line = isLargeText ? Column : Row;

  return (
    <HomeCard gap={spacing.md}>
      <CardTitle title={t('home.quickActionsTitle')} />
      <Line spacing={spacing.sm} style={FULL_WIDTH}>
        {items.map((item) => (
          <Column key={item.key} modifiers={isLargeText ? undefined : FILL_ROW} style={isLargeText ? FULL_WIDTH : undefined}>
            <QuickActionCell item={item} />
          </Column>
        ))}
      </Line>
    </HomeCard>
  );
}

/** 칸 하나: 옅은 바탕의 둥근 칸 전체가 버튼이다(아이콘 + 이름, 가운데 정렬). 칸 폭은 바깥 래퍼가 정한다. */
function QuickActionCell({ item }: { item: QuickAction }) {
  const colors = useNativeColors();

  return (
    <Column
      testID={`home-quick-${item.key}`}
      alignment="center"
      spacing={spacing.xs}
      onPress={item.onPress}
      modifiers={pressableA11y(item.label)}
      style={{
        width: '100%',
        paddingVertical: spacing.sm + spacing.xs,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.tonal,
      }}>
      <Icon name={item.icon} size={ICON_SIZE} color={colors.actionText} style={ICON_FRAME} />
      <NativeText variant="subhead" center>
        {item.label}
      </NativeText>
    </Column>
  );
}
