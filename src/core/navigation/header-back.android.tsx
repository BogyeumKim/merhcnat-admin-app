import type { NativeStackNavigationOptions } from 'expo-router';

import { useTranslation } from '@/shared/i18n';
import { closeScreen } from '@/shared/lib/close-screen';
import { useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { icons } from '@/shared/ui/icons';

const TARGET = 48;
const GLYPH = 24;
/** 툴바는 시작 여백(16) 밖의 터치를 받지 않아 48 영역을 모두 안쪽에 두고, 화살표만 시작 쪽에 붙인다. */
const STYLE = {
  width: TARGET,
  height: TARGET,
  paddingStart: 4,
  borderRadius: TARGET / 2,
  overflow: 'hidden',
  alignItems: 'flex-start',
  justifyContent: 'center',
} as const;

function HeaderBackButton() {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <AppPressable label={t('common.back')} testID="header-back" onPress={closeScreen} style={STYLE}>
      <AppIcon name={icons.back} size={GLYPH} color={colors.text} />
    </AppPressable>
  );
}

/**
 * 네이티브 헤더의 뒤로 화살표(Android). `headerBackIcon`은 react-native-screens가 색을 입힌 뒤 그림을 갈아 끼워, 화면을 연 채
 * 라이트/다크가 바뀌면 이전 색으로 남아 보이지 않았다(에뮬레이터 실측 2026-12-23). 그래서 앱 버튼으로 그린다.
 */
export const HEADER_BACK: NativeStackNavigationOptions = {
  headerLeft: ({ canGoBack }) => (canGoBack ? <HeaderBackButton /> : null),
};
