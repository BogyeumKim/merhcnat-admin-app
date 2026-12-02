import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';
import { icons } from '@/shared/ui/icons';

import { CardTitle, HomeCard, IconBadge, ROW_PADDING, RowDivider } from './home-card';

export type TodoItem = {
  key: string;
  icon: DecorativeIconProps['name'];
  /** `danger`: 실패처럼 바로 봐야 하는 일(옅은 오류색 배지). `neutral`: 진행 중인 일. */
  tone: 'danger' | 'neutral';
  label: string;
  count: number;
  onPress: () => void;
};

/**
 * "확인할 일" 카드(Shopify·Stripe 홈의 할 일 목록): 0이 아닌 항목만 한 행씩(배지 + 문구 + 건수 + 쉐브론), 누르면 웹의 그 목록.
 * 항목을 고르는 것은 화면 훅이다(`useHomeScreen().todos`). 모두 0이거나 서버가 보내지 않아도 카드는 그대로 두고
 * 조용한 한 줄 "확인할 일이 없어요"를 보인다(토스·Stripe 할 일 목록의 빈 상태: 행동 버튼 없음). 뜻은 색만이 아니라 문구로 전한다.
 */
export function TodoCard({ items }: { items: readonly TodoItem[] }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard shape="list" gap={0}>
      <View style={{ paddingVertical: ROW_PADDING }}>
        <CardTitle title={t('home.todoTitle')} />
      </View>
      {items.length === 0 ? (
        <>
          <RowDivider />
          <AppText testID="home-todo-empty" variant="subhead" tone="secondary" style={{ paddingVertical: ROW_PADDING }}>
            {t('home.todoEmpty')}
          </AppText>
        </>
      ) : null}
      {items.map((item) => {
        const count = t('home.todoCount', { count: item.count });
        return (
          <Fragment key={item.key}>
            <RowDivider />
            <AppPressable
              testID={`home-todo-${item.key}`}
              label={`${item.label}, ${count}`}
              onPress={item.onPress}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs, paddingVertical: ROW_PADDING }}>
              <IconBadge icon={item.icon} tone={item.tone} />
              {/* 문구 | 건수. 한 줄에 들어가지 않으면 건수가 문구 아래 줄로 내려간다. */}
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm + spacing.xs }}>
                <AppText variant="body" style={{ flexGrow: 1 }}>
                  {item.label}
                </AppText>
                <AppText variant="headline" tabular>
                  {count}
                </AppText>
              </View>
              <AppIcon name={icons.chevronRight} size={18} color={colors.secondaryText} />
            </AppPressable>
          </Fragment>
        );
      })}
    </HomeCard>
  );
}
