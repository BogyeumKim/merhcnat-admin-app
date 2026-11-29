import { Column, Row } from '@expo/ui';

import type { MenuItemId } from '@/features/menu';
import { openWebTab, WEB_PATHS } from '@/features/web-tabs';
import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { HomeCard } from './home-card';

/** 라벨은 메뉴 카탈로그 문구(`menu.items.<id>.title`), 이동은 웹 전체메뉴 탭. */
const ACTIONS = [
  { id: 'faq', path: WEB_PATHS.faq },
  { id: 'notices', path: WEB_PATHS.notices },
] as const satisfies readonly { id: MenuItemId; path: string }[];

/** 톤 버튼(FAQ, 공지)이 있는 고객지원 카드. Korpay 디자인의 고객지원 블록과 같다. */
export function SupportCard() {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard title={t('home.supportTitle')}>
      <Row spacing={spacing.sm} style={{ width: '100%' }}>
        {ACTIONS.map(({ id, path }) => (
          <Column
            key={id}
            testID={`home-${id}`}
            onPress={() => openWebTab(path)}
            modifiers={pressableA11y()}
            style={{ paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radius.md, backgroundColor: colors.tonal }}>
            <NativeText variant="label">{t(`menu.items.${id}.title`)}</NativeText>
          </Column>
        ))}
      </Row>
    </HomeCard>
  );
}
