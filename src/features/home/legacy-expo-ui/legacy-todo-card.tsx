import { Column, Icon, Row } from '@expo/ui';
import type { ComponentProps } from 'react';
import { Fragment } from 'react';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { Divider } from '@/shared/ui/divider';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { CardTitle, HomeCard, IconBadge } from './legacy-home-card';

export type TodoItem = {
  key: string;
  icon: ComponentProps<typeof Icon>['name'];
  /** `danger`: 실패처럼 바로 봐야 하는 일(옅은 오류색 배지). `neutral`: 진행 중인 일. */
  tone: 'danger' | 'neutral';
  label: string;
  count: number;
  onPress: () => void;
};

/**
 * "확인할 일" 카드(Shopify·Stripe 홈의 할 일 목록): 0이 아닌 항목만 한 행씩(배지 + 문구 + 건수 + 쉐브론), 누르면 웹의 그 목록.
 * 항목을 고르는 것은 화면 훅이고(`useHomeScreen().todos`), 모두 0이면 카드 자체를 그리지 않는다. 뜻은 색만이 아니라 문구로 전한다.
 */
export function TodoCard({ items }: { items: readonly TodoItem[] }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard shape="list" gap={0}>
      <Column style={{ width: '100%', paddingVertical: spacing.sm + spacing.xs }}>
        <CardTitle title={t('home.todoTitle')} />
      </Column>
      {items.map((item) => {
        const count = t('home.todoCount', { count: item.count });
        return (
          <Fragment key={item.key}>
            <Divider color={colors.separator} />
            <Row
              testID={`home-todo-${item.key}`}
              alignment="center"
              spacing={spacing.sm + spacing.xs}
              onPress={item.onPress}
              modifiers={pressableA11y(`${item.label}, ${count}`)}
              style={{ width: '100%', paddingVertical: spacing.sm + spacing.xs }}>
              <IconBadge icon={item.icon} tone={item.tone} />
              <Column modifiers={FILL_ROW}>
                <NativeText variant="body">{item.label}</NativeText>
              </Column>
              <NativeText variant="headline" tabular>
                {count}
              </NativeText>
              <Icon name={icons.chevronRight} size={18} color={colors.secondaryText} />
            </Row>
          </Fragment>
        );
      })}
    </HomeCard>
  );
}
