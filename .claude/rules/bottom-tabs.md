---
paths:
  - "src/core/navigation/app-tabs/**"
  - "src/app/_layout.tsx"
  - "src/app/**/_layout.tsx"
---

# 하단 탭 규칙 (iOS/Android 공통 `NativeTabs`)

- 탭 목록의 단일 출처는 `src/core/navigation/app-tabs/config/tabs.ts`. 탭을 추가하면 ① `TAB_ITEMS`, ② `src/app/(tabs)/<name>.tsx` route, ③ `TAB_ITEMS`의 `sf`(iOS SF Symbols)와 `md`(Android Material Symbols 이름) 아이콘을 함께 지정한다.
- 사용자 타입별로 탭이 달라지면 `.claude/rules/user-types.md`의 capability로 `NativeTabs.Trigger hidden`을 제어한다. 탭 구성은 로그인 세션 동안 바뀌지 않아야 한다 (런타임 추가/삭제는 네비게이터를 다시 마운트한다).
- **iOS**: `NativeTabs` (`expo-router/native-tabs`, `unstable-` 경로 아님). 두 플랫폼이 함께 읽는 `backgroundColor`/`iconColor`/`labelStyle`을 지정하면 Liquid Glass 효과가 사라지므로 iOS에는 넘기지 않는다. Liquid Glass는 **iOS 26+ SDK(Xcode 26+)로 빌드해야** 적용된다.
- **선택 색(2026-12-06 사용자 승인)**: 선택 탭 아이콘·라벨은 행동색 `action`(라이트 #E10033, 다크 #E51E43), 비선택은 중립 회색. iOS는 `NativeTabs` `tintColor`(시스템 틴트, Liquid Glass 유지), Android는 아래 `iconColor`/`labelStyle`. 아이콘은 iOS SF(선택 `.fill`), Android `md`(expo-symbols 글꼴 = Material Symbols Outlined 400 고정: `md`로는 Rounded·채움을 고를 수 없어 그대로 둔다. Rounded가 필요하면 `src` 이미지나 `drawable` 리소스를 추가해야 한다).
- **Android**: 같은 `NativeTabs`(Material 3 `BottomNavigationView`). 아이콘은 `NativeTabs.Trigger.Icon`의 `md`. 기본 색은 시드에서 생성돼 연보라 톤이라 앱 디자인과 어울리지 않으므로 공개 prop만으로 맞춘다(`app-tabs.tsx`):
  - Android 전용 prop(`disableIndicator`·`rippleColor`·`labelVisibilityMode`, 타입 `@platform android`)은 iOS가 읽지 않으므로 분기 없이 넘긴다: M3 활성 인디케이터 없음(`disableIndicator`, 선택은 빨간 아이콘·라벨만, 2026-12-06 사용자 결정. 이전 `actionSurface` pill을 대체), 리플 `pressOverlay`(ink 10%, M3 pressed state layer), 라벨 항상 표시(`labeled`).
  - 공용 prop은 `process.env.EXPO_OS === 'android'`일 때만: 배경 `card`, 아이콘·라벨 선택 `action`/비선택 `secondaryText`, 라벨 크기 `TAB_LABEL_FONT_SIZE`(M3 label-medium 12sp, 선택/비선택 같은 크기, `config/tabs.ts`).
  - **바 높이는 바꾸지 않는다.** `NativeTabs`/react-native-screens에 높이 prop이 없고, Material이 최소 높이(M3 80dp) + 시스템 내비게이션 바 인셋으로 정한다(48dp 터치 영역·큰 글꼴 대응 포함). 아이콘·인디케이터 크기도 expo-router가 노출하지 않는다. 비공개 Material 리소스 덮어쓰기, config plugin, `unstable_nativeProps`, 커스텀 탭 바로 줄이지 않는다.
  - 별도 Compose 탭 바, `js-tabs`, JS 커스텀 탭 바를 만들지 않는다. 항상 `NativeTabs`다.
- 탭 화면의 아래 여백: iOS는 내용이 Liquid Glass 바 뒤로 흐르며 첫 스크롤 뷰가 자동 인셋된다(WebView는 `WebScreen`의 `contentInsetAdjustmentBehavior="automatic"`). **Android는 탭 화면이 `useTabBarInset()`(`shared/lib`)을 아래 여백으로 준다**(홈 `ScrollView` `contentContainerStyle`, `WebScreen` 컨테이너): react-native-screens 4.30.1의 탭 `SafeAreaView`가 탭 바 높이를 0으로 받는 버그(#4664)로 `NativeTabs.Trigger disableAutomaticContentInsets`를 Android에서만 켰다. 새 탭 화면도 같은 훅을 쓴다. 라이브러리 수정 후 되돌린다(`docs/architecture/webview.md` "인셋").
