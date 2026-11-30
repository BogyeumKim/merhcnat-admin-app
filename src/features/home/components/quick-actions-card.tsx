import { Column, Icon, Row } from '@expo/ui';
import type { ComponentProps } from 'react';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { CardTitle, HomeCard } from './home-card';

const FULL_WIDTH = { width: '100%' } as const;
const CELL_GAP = spacing.sm;
const ICON_SIZE = 24;
/**
 * 아이콘 고정 정사각형 프레임. SF Symbol은 글리프마다 고유 높이가 달라(`paperplane`·`wonsign.circle`이 약 4pt 큼) 프레임이 없으면
 * 한 줄의 두 칸 높이가 달랐다(Duo 실측). Material Symbols는 모두 24라 Android는 그대로다(`PasswordToggle`과 같은 방식).
 */
const ICON_FRAME = { width: ICON_SIZE, height: ICON_SIZE } as const;

export type Shortcut = {
  key: string;
  icon: ComponentProps<typeof Icon>['name'];
  label: string;
  onPress: () => void;
};

/**
 * "바로가기" 카드: 자주 여는 웹 화면 네 개(결제 요청·거래내역·정산내역·현금영수증). 모든 계정에 같은 네 개를 보이고,
 * 쓸 수 없는 메뉴는 도착한 웹 화면이 배지·이유 시트로 알린다(웹 메뉴와 같은 규칙).
 * 2×2 칸: 두 줄에 두 칸씩, 칸은 `FILL_ROW`로 카드 폭을 반씩 나눈다(접힌 Fold 344dp에서 칸 약 130dp라 이름이 한 줄에 들어간다).
 * 칸 안은 아이콘 위·이름 아래. 손쉬운 사용 글꼴(`isLargeText`)에서는 나란한 칸을 위아래로 쌓는다(`SupportContactButtons`와 같은 규칙).
 */
export function ShortcutsCard({ items }: { items: readonly Shortcut[] }) {
  const { t } = useTranslation();
  const { isLargeText } = useWindowLayout();
  const Pair = isLargeText ? Column : Row;
  const rows = [items.slice(0, 2), items.slice(2, 4)];

  return (
    <HomeCard gap={spacing.md}>
      <CardTitle title={t('home.shortcutsTitle')} />
      <Column spacing={CELL_GAP} style={FULL_WIDTH}>
        {rows.map((pair) => (
          <Pair key={pair.map((item) => item.key).join()} spacing={CELL_GAP} style={FULL_WIDTH}>
            {pair.map((item) => (
              <Column key={item.key} modifiers={isLargeText ? undefined : FILL_ROW} style={isLargeText ? FULL_WIDTH : undefined}>
                <ShortcutCell item={item} />
              </Column>
            ))}
          </Pair>
        ))}
      </Column>
    </HomeCard>
  );
}

/** 칸 하나: 옅은 바탕의 둥근 칸 전체가 버튼이다(아이콘 + 이름, 가운데 정렬). 칸 폭은 바깥 래퍼가 정한다. */
function ShortcutCell({ item }: { item: Shortcut }) {
  const colors = useNativeColors();

  return (
    <Column
      testID={`home-shortcut-${item.key}`}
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
