import { NativeTabs } from 'expo-router/native-tabs';

import { useTranslation } from '@/shared/i18n';
import { useNativeColors } from '@/shared/theme';

import { TAB_ITEMS, TAB_LABEL_FONT_SIZE } from '../config/tabs';

/**
 * 두 플랫폼 공용 탭. iOS는 iOS 26+ SDK로 빌드하면 시스템 Liquid Glass 탭바를 쓴다.
 *  - Android 전용 prop(`indicatorColor`·`rippleColor`·`labelVisibilityMode`)은 iOS가 읽지 않으므로 그대로 넘긴다.
 *  - 두 플랫폼이 함께 읽는 색·글자 prop(`backgroundColor`·`iconColor`·`labelStyle`)은 iOS에 넘기면 glass가 사라지므로 Android에만 준다.
 *  Android(Material 3 내비게이션 바)는 기본값이 생성된 팔레트의 라벤더 틴트라 홈 카드와 같은 흰 표면, 선택은 ink, 나머지는 회색,
 *  선택 아이콘 뒤 M3 활성 인디케이터는 중립 `tonal`, 누름 리플은 `pressOverlay`로 맞춘다. 라벨은 항상 보인다(M3 label-medium).
 *  바 높이는 prop이 아니다(Material 최소 높이 + 시스템 내비게이션 인셋): `.claude/rules/bottom-tabs.md`.
 */
export default function AppTabs() {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const androidAppearance =
    process.env.EXPO_OS === 'android'
      ? {
          backgroundColor: colors.card,
          iconColor: { default: colors.secondaryText, selected: colors.ink },
          labelStyle: {
            default: { color: colors.secondaryText, fontSize: TAB_LABEL_FONT_SIZE },
            selected: { color: colors.ink },
          },
        }
      : {};

  return (
    <NativeTabs
      minimizeBehavior="onScrollDown"
      labelVisibilityMode="labeled"
      indicatorColor={colors.tonal}
      rippleColor={colors.pressOverlay}
      {...androidAppearance}
    >
      {TAB_ITEMS.map(({ name, labelKey, sf, md, web }) => (
        <NativeTabs.Trigger key={name} name={name} disableScrollToTop={web} disablePopToTop={web}>
          <NativeTabs.Trigger.Label>{t(labelKey)}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={sf} md={md} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
