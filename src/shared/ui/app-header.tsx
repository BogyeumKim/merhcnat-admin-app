import { Column, type Icon } from '@expo/ui';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { CONTENT_WIDTHS, spacing, useNativeColors, type ContentWidth } from '@/shared/theme';

import { BrandLogo } from './brand-logo';
import { IconButton } from './icon-button';
import { ICON_BUTTON_TARGET } from './icon-button.types';
import { NativeHost } from './native-host';
import { NativeText } from './native-text';

/** 제목 왼쪽 여백 36 = `TabScreen canvas` 본문 여백 16 + 홈 카드 안쪽 여백 20. 카드 안 글자와 같은 세로줄에 맞춘다. */
const TITLE_INSET = spacing.md + spacing.md + spacing.xs;

type HeaderAction = {
  icon: ComponentProps<typeof Icon>['name'];
  label: string;
  testID: string;
  onPress: () => void;
};

/**
 * 탭 화면 상단 바. `title`(+ `subtitle`)이 있으면 왼쪽에 이름표(홈: 상호/아이디 또는 "전체 가맹점"/가맹점 수), 없으면 워드마크.
 *  이름표는 누를 수 없는 글자다(범위 선택기가 아님). 글자는 아래 카드 안 글자와 같은 세로줄(본문 여백 16 + 카드 안쪽 여백 20)에 둔다.
 *  대부분의 소비자/핀테크 앱이 쓰는 패턴으로, 왼쪽에 브랜드 워드마크, 오른쪽에 아이콘 액션(알림)을 둔다.
 *  일반 RN `View` 행이며, 각 액션은 44pt 터치 영역의 작은 `@expo/ui` Host다.
 *  넓은 창(펼친 폴더블)에서는 아래 본문(`FormColumn`)과 같은 최대 폭(`contentWidth`, 기본 `CONTENT_MAX_WIDTH`)으로 가운데 둔다. 창 끝까지 늘어나면
 *  제목은 왼쪽 끝, 알림 버튼은 오른쪽 끝에 떨어져 가운데 카드 열과 맞지 않았다.
 */
export function AppHeader({
  actions,
  title,
  subtitle,
  contentWidth = 'form',
}: {
  actions: readonly HeaderAction[];
  title?: string;
  subtitle?: string;
  /** 아래 본문과 같은 최대 폭 종류(`TabScreen contentWidth`). */
  contentWidth?: ContentWidth;
}) {
  const colors = useNativeColors();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        maxWidth: CONTENT_WIDTHS[contentWidth],
        alignSelf: 'center',
        paddingLeft: TITLE_INSET,
        paddingRight: spacing.sm,
        paddingTop: spacing.xs,
        // 스크롤 영역은 헤더 바로 아래에서 잘린다. 아래 여백이 없으면 올라가는 카드가 부제목에 붙어 보였다(Fold 실측).
        paddingBottom: spacing.sm,
        minHeight: ICON_BUTTON_TARGET + spacing.sm,
      }}>
      {title ? (
        <View style={{ flex: 1 }}>
          <NativeHost>
            <Column spacing={spacing.xxs} style={{ width: '100%' }}>
              <NativeText variant="figure">{title}</NativeText>
              {subtitle ? (
                <NativeText variant="subhead" tone="secondary">
                  {subtitle}
                </NativeText>
              ) : null}
            </Column>
          </NativeHost>
        </View>
      ) : (
        <BrandLogo height={26} />
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {actions.map((action) => (
          <View key={action.testID} style={{ width: ICON_BUTTON_TARGET, height: ICON_BUTTON_TARGET }}>
            <NativeHost fill>
              <IconButton icon={action.icon} label={action.label} onPress={action.onPress} testID={action.testID} color={colors.ink} />
            </NativeHost>
          </View>
        ))}
      </View>
    </View>
  );
}
