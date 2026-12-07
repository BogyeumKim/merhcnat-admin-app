import { Column, type Icon } from '@expo/ui';
import type { ComponentProps } from 'react';

import { radius, spacing, useNativeColors } from '@/shared/theme';

import { DecorativeIcon } from './decorative-icon';
import { NativeText } from './native-text';

type IconName = ComponentProps<typeof Icon>['name'];

/** 웹 `EmptyState`(카드 안)와 같은 크기: 아이콘 40, 위아래 40·좌우 24. */
const ICON = 40;
const PADDING_VERTICAL = spacing.xl + spacing.sm;

/**
 * 결과 없음·준비 중 안내 카드: 카드 색 둥근 묶음 안에 회색 아이콘 하나 + 굵은 한 줄(+ 회색 보조 한 줄), 가운데 정렬.
 *  웹 `EmptyState`를 `Card` 안에 둔 모양과 같다(토스·당근 빈 목록처럼 조용하게). `TabScreen canvas` 위에 둔다.
 */
export function EmptyState({ icon, title, description }: { icon?: IconName; title: string; description?: string }) {
  const colors = useNativeColors();

  return (
    <Column
      alignment="center"
      spacing={spacing.xs}
      style={{ width: '100%', borderRadius: radius.lg, backgroundColor: colors.card, paddingVertical: PADDING_VERTICAL, paddingHorizontal: spacing.lg }}>
      {/* 장식용: 제목이 뜻을 전한다 */}
      {icon ? <DecorativeIcon name={icon} size={ICON} color={colors.secondaryText} /> : null}
      <NativeText variant="label" center>
        {title}
      </NativeText>
      {description ? (
        <NativeText variant="subhead" tone="secondary" center>
          {description}
        </NativeText>
      ) : null}
    </Column>
  );
}
