import { Stack, useLocalSearchParams } from 'expo-router';

import { useTranslation } from '@/shared/i18n';
import { icons } from '@/shared/ui/icons';
import { StatusHeader } from '@/shared/ui/status-header';
import { TabScreen } from '@/shared/ui/tab-screen';

import { MENU_CATALOG, type MenuItemId } from '../model/catalog';

const KNOWN_IDS: readonly string[] = MENU_CATALOG.flatMap((category) => category.items.map((item) => item.id));

function isMenuItemId(value: unknown): value is MenuItemId {
  return typeof value === 'string' && KNOWN_IDS.includes(value);
}

/** 화면(대부분 WebView)이 아직 없는 기능의 임시 화면: 중립 상태 헤더("준비 중이에요" + 회색 한 줄). 기능 이름은 카탈로그 항목에서 가져와 네이티브 헤더에 표시한다. */
export default function FeaturePlaceholderScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const title = isMenuItemId(id) ? t(`menu.items.${id}.title`) : t('menu.title');

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title }} />
      <TabScreen canvas>
        <StatusHeader icon={icons.maintenance} title={t('menu.preparingTitle')} body={t('menu.preparing')} />
      </TabScreen>
    </>
  );
}
