import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';
import { icons } from '@/shared/ui/icons';

import { CardTitle, EmptyLine, HomeCard, IconBadge, ROW_PADDING, RowDivider, type IconTone } from './home-card';

export type TodoItem = {
  key: string;
  icon: DecorativeIconProps['name'];
  /** 배지 색조: `danger`는 실패처럼 바로 봐야 하는 일, 그 밖은 내용 범주(`IconTone`). */
  category: IconTone;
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
          <EmptyLine testID="home-todo-empty" icon={icons.emptyTodo} text={t('home.todoEmpty')} style={{ paddingVertical: ROW_PADDING }} />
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
              highlight
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs, paddingVertical: ROW_PADDING }}>
              <IconBadge icon={item.icon} tone={item.category} />
              {/* 문구 | 건수(목록 행 표준): 건수는 늘 오른쪽 끝·세로 가운데, 길면 문구만 줄바꿈한다(접힌 Duo 영어에서 건수가 아래 줄로 내려갔다). */}
              <AppText variant="body" style={{ flex: 1 }}>
                {item.label}
              </AppText>
              <AppText variant="headline" tabular>
                {count}
              </AppText>
              <AppIcon name={icons.chevronRight} size={18} color={colors.secondaryText} />
            </AppPressable>
          </Fragment>
        );
      })}
    </HomeCard>
  );
}
