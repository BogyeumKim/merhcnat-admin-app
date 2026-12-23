import { Appearance } from 'react-native';
import { create } from 'zustand';

import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

/** 화면 모드: `auto`는 휴대폰 설정을 따른다. 값은 RN `Appearance.setColorScheme`이 받는 이름 그대로다. */
export const THEME_PREFERENCES = ['auto', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

const useStore = create<{ preference: ThemePreference }>(() => {
  const saved = storage.getString(STORAGE_KEYS.themePreference);
  return { preference: THEME_PREFERENCES.find((value) => value === saved) ?? 'auto' };
});

export const useThemePreference = () => useStore((state) => state.preference);

/** 고른 즉시 앱 전체(네이티브 컨트롤, 웹 탭 포함)에 적용하고 기기에 기억한다. */
export function setThemePreference(preference: ThemePreference) {
  storage.setString(STORAGE_KEYS.themePreference, preference);
  Appearance.setColorScheme(preference);
  useStore.setState({ preference });
}

/**
 * 앱 시작 때 첫 화면을 그리기 전에 저장된 화면 모드를 적용한다. 한 번이면 된다: Android 야간 모드 값은 Activity가 다시 만들어져도 남는다.
 * `expo-system-ui`를 설치하지 않는다: Activity를 만들 때마다 이 값을 시스템 설정으로 되돌린다(앱 테마가 DayNight라 없어도 휴대폰 설정을 따른다).
 */
export function applySavedTheme() {
  const { preference } = useStore.getState();
  if (preference !== 'auto') Appearance.setColorScheme(preference);
}
