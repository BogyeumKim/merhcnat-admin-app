import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Material 3 내비게이션 바(`BottomNavigationView`, material 1.13.0 `Base.Widget.Material3.BottomNavigationView`) 치수(dp).
 * 최소 높이 80, 항목 위 12 + 아이콘 24 + 아이콘·라벨 간격 4 + 라벨 줄 높이 16sp(label-medium) + 아래 16. 라벨은 sp라 글꼴 배율만큼 늘어난다.
 */
const M3_NAV_BAR = { minHeight: 80, paddingTop: 12, icon: 24, labelGap: 4, labelLineHeight: 16, paddingBottom: 16 } as const;

/**
 * Android: 탭 바 높이 + 시스템 내비게이션 인셋(dp). 탭 화면 콘텐츠의 아래 끝 여백으로 쓴다.
 *
 * 왜 직접 계산하는가: react-native-screens 4.30.1 Android `TabsContainer`는 콘텐츠를 창 전체 높이로 두고 탭 바를 그 위에 겹친다.
 * expo-router `NativeTabs`가 각 탭을 감싸는 `SafeAreaView`(edges bottom, insetType all)가 탭 바 높이(interface inset)를 받아야 하는데,
 * 탭 바가 아직 배치되지 않았을 때 읽은 0이 남아 시스템 인셋만 반영되는 버그가 있다(software-mansion/react-native-screens#4664, 메인테이너 재현 확인,
 * 2026-12 현재 열림. 리스너가 하나뿐인 문제 #5127은 5.0.0-beta.2에만 수정). 탭 바 높이는 JS에 노출되지 않는다(#3627).
 * 그래서 Android 탭에서는 그 감싸기를 끄고(`disableAutomaticContentInsets`, `core/navigation/app-tabs`) 이 값을 화면이 아래 여백으로 쓴다.
 * 라이브러리가 고쳐지면 이 파일과 `disableAutomaticContentInsets`를 지우고 기본 감싸기로 돌아간다.
 * 높이는 Material 사양(최소 80dp)과 라벨 줄 높이(글꼴 배율)로 정하고, 큰 쪽을 쓴다(작게 잡으면 마지막 줄이 가려진다).
 */
export function useTabBarInset(): number {
  const { bottom } = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const content =
    M3_NAV_BAR.paddingTop + M3_NAV_BAR.icon + M3_NAV_BAR.labelGap + M3_NAV_BAR.labelLineHeight * fontScale + M3_NAV_BAR.paddingBottom;
  return Math.ceil(Math.max(M3_NAV_BAR.minHeight, content)) + bottom;
}
