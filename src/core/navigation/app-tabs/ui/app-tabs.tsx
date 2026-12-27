import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useNativeColors } from '@/shared/theme';

import { TAB_ITEMS, TAB_LABEL_FONT_SIZE } from '../config/tabs';

/**
 * 두 플랫폼 공용 탭. iOS는 iOS 26+ SDK로 빌드하면 시스템 Liquid Glass 탭바를 쓴다.
 *  - Android 전용 prop(`disableIndicator`·`rippleColor`·`labelVisibilityMode`)은 iOS가 읽지 않으므로 그대로 넘긴다.
 *  - 두 플랫폼이 함께 읽는 색·글자 prop(`backgroundColor`·`iconColor`·`labelStyle`)은 iOS에 넘기면 glass가 사라지므로 Android에만 준다.
 *  선택 탭은 두 플랫폼 모두 행동색 `action`(브랜드 빨강 계열, 2026-12-06 사용자 승인): iOS는 `tintColor`(시스템 틴트라 glass 유지), Android는 선택 아이콘·라벨 색.
 *  Android(Material 3 내비게이션 바)는 기본값이 생성된 팔레트의 라벤더 틴트라 홈 카드와 같은 흰 표면, 나머지는 회색,
 *  선택 아이콘 뒤 M3 활성 인디케이터와 누름 리플은 쓰지 않는다. 라벨은 항상 보인다(M3 label-medium).
 *  바 높이는 prop이 아니다(Material 최소 높이 + 시스템 내비게이션 인셋): `.claude/rules/bottom-tabs.md`.
 */
/**
 * Android는 탭 화면의 아래 여백을 화면이 직접 준다(`useTabBarInset`): expo-router의 자동 감싸기(`SafeAreaView`)가 react-native-screens 4.30.1
 * 버그로 탭 바 높이를 0으로 받아 마지막 줄이 탭 바에 가려졌다(펼친 Fold 전체메뉴, react-native-screens#4664). iOS는 이 값이 스크롤 뷰 자동 인셋을
 * 끄므로 켜 둔다(`false`).
 */
const ANDROID_OWN_BOTTOM_INSET = process.env.EXPO_OS === 'android';

/** 스크롤할 때 탭 바 줄이기는 iOS 26부터다. 그 아래에 넘기면 react-native-screens가 경고를 낸다. */
const MINIMIZE_BEHAVIOR = Platform.OS === 'ios' && Number.parseInt(Platform.Version, 10) >= 26 ? 'onScrollDown' : undefined;

export default function AppTabs() {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const androidAppearance =
    process.env.EXPO_OS === 'android'
      ? {
          backgroundColor: colors.card,
          iconColor: { default: colors.secondaryText, selected: colors.action },
          labelStyle: {
            default: { color: colors.secondaryText, fontSize: TAB_LABEL_FONT_SIZE },
            selected: { color: colors.action },
          },
        }
      : {};

  return (
    <NativeTabs
      minimizeBehavior={MINIMIZE_BEHAVIOR}
      labelVisibilityMode="labeled"
      tintColor={colors.action}
      // 선택 표시는 빨간 아이콘·라벨만(인디케이터 pill 없음, 2026-12-06 사용자 결정).
      disableIndicator
      // iOS 18 이하: 스크롤 끝 판정은 화면의 첫 스크롤 뷰만 보므로 웹 탭(WKWebView)에서는 늘 "끝"이라 바가 투명해져 목록이 탭 라벨과 겹쳤다
      // (iPhone SE). 항상 불투명 바를 쓴다. iOS 26+(Liquid Glass)는 시스템이 그려 영향 없음.
      disableTransparentOnScrollEdge
      // 누를 때 퍼지는 원 없음(2026-12-27 사용자 결정). 끄는 prop이 없어 투명색을 준다.
      rippleColor="transparent"
      {...androidAppearance}
    >
      {TAB_ITEMS.map(({ name, labelKey, icon, web }) => (
        <NativeTabs.Trigger
          key={name}
          name={name}
          disableScrollToTop={web}
          disablePopToTop={web}
          disableAutomaticContentInsets={ANDROID_OWN_BOTTOM_INSET}>
          <NativeTabs.Trigger.Label>{t(labelKey)}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={icon} renderingMode="template" />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
