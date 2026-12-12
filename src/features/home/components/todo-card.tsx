import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';
import { icons } from '@/shared/ui/icons';
import { DISCLOSURE_SIZE } from '@/shared/ui/list-row-metrics';

import { CardTitle, EmptyLine, HomeCard, LIST_ROW, ROW_PADDING, RowBadge, RowDivider, useRowLine, type IconTone } from './home-card';

export type TodoItem = {
  key: string;
  icon: DecorativeIconProps['name'];
  /** 배지 색조: `danger`는 실패처럼 바로 봐야 하는 일, 그 밖은 내용 범주(`IconTone`). */
  category: IconTone;
  label: string;
  /** 건수. 없으면 건수 없이 문구만(가맹점 상태 확인 필요). */
  count?: number;
  onPress: () => void;
};

/**
 * "확인할 일" 카드(Shopify·Stripe 홈의 할 일 목록): 0이 아닌 항목만 한 행씩(배지 + 문구 + 건수 + 쉐브론), 누르면 웹의 그 목록.
 * 항목을 고르는 것은 화면 훅이다(`useHomeScreen().todos`). 모두 0이거나 서버가 보내지 않아도 카드는 그대로 두고
 * 조용한 한 줄 "확인할 일이 없어요"를 보인다(토스·Stripe 할 일 목록의 빈 상태: 행동 버튼 없음). 뜻은 색만이 아니라 문구로 전한다.
 * `items`가 `null`이면 불러오지 못한 것: 같은 자리에 "확인할 일을 불러오지 못했어요"(다시 시도는 대표 카드의 ↻ 하나).
 */
export function TodoCard({ items }: { items: readonly TodoItem[] | null }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const rowLine = useRowLine();

  return (
    <HomeCard shape="list" gap={0}>
      <CardTitle title={t('home.todoTitle')} />
      {items === null || items.length === 0 ? (
        <>
          <RowDivider />
          {items === null ? (
            <AppText testID="home-todo-failed" variant="subhead" tone="secondary" style={{ paddingVertical: ROW_PADDING }}>
              {t('home.todoLoadFailed')}
            </AppText>
          ) : (
            <EmptyLine testID="home-todo-empty" icon={icons.emptyTodo} text={t('home.todoEmpty')} style={{ paddingVertical: ROW_PADDING }} />
          )}
        </>
      ) : null}
      {items?.map((item) => {
        const count = item.count === undefined ? undefined : t('home.todoCount', { count: item.count });
        return (
          <Fragment key={item.key}>
            <RowDivider />
            <AppPressable
              testID={`home-todo-${item.key}`}
              label={[item.label, count].filter(Boolean).join(', ')}
              onPress={item.onPress}
              highlight
              style={LIST_ROW}>
              <RowBadge icon={item.icon} tone={item.category} />
              {/* 문구 | 건수(목록 행 표준): 건수는 늘 오른쪽 끝·세로 가운데, 길면 문구만 줄바꿈한다(접힌 Duo 영어에서 건수가 아래 줄로 내려갔다).
                  손쉬운 사용 글꼴에서는 문구가 한 줄을 다 쓰고 건수·쉐브론이 그 아래 오른쪽 끝으로 간다(설정 앱 행의 값처럼). */}
              <AppText variant="body" style={[{ flex: 1 }, rowLine]}>
                {item.label}
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: LIST_ROW.gap, marginLeft: 'auto' }}>
                {count ? (
                  <AppText variant="headline" tabular>
                    {count}
                  </AppText>
                ) : null}
                <AppIcon name={icons.chevronRight} size={DISCLOSURE_SIZE} color={colors.secondaryText} />
              </View>
            </AppPressable>
          </Fragment>
        );
      })}
    </HomeCard>
  );
}
