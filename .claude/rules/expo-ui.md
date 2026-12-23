---
paths:
  - "src/**/*.tsx"
---

# @expo/ui 사용 규칙

- UI는 `@expo/ui`를 기본으로 한다(폼·시트·설정·입력). 예외: 직접 디자인한 대시보드형 화면(홈)은 RN `View`/`Text`/`ScrollView`/`Pressable`로 그린다(아래 "RN 화면", 2026-12-02 사용자 결정). 순서: universal(`@expo/ui`) → 플랫폼별(`@expo/ui/swift-ui`, `@expo/ui/jetpack-compose`) → RN 내장(컴포넌트가 없을 때만).
- 바텀시트, 피커, 슬라이더, 스위치, 메뉴, 폼 섹션에 Reanimated 직접 구현·`@gorhom/bottom-sheet`·RN `Picker`/`Switch`를 쓰지 않는다.
- 모든 `@expo/ui` 트리는 `Host`로 감싼다. `Host`는 `@expo/ui` 루트에서만 import.
- `@expo/ui/swift-ui`는 iOS 전용, `@expo/ui/jetpack-compose`는 Android 전용. 다른 플랫폼에서 import하면 런타임 크래시. `.ios.tsx`/`.android.tsx`로 분리하고 feature의 `components/`(공용이면 `shared/ui/`)에 둔다 (`src/app/` 안에서는 플랫폼 확장자 불가). 같은 이름의 기본 파일도 함께 둔다.
- `BottomSheet`는 `isPresented` / `onDismiss` / `snapPoints`. 다른 라이브러리의 prop(`isOpen`, `onChange`)을 쓰지 않는다.
- `TextInput`의 `value`는 `useNativeState` 객체이고 `onChangeText`는 `'worklet'`이다.
- universal `List`/`ListItem`은 짧은 고정 그룹(설정, 상세 행)용. 대용량·가변 데이터는 플랫폼별 recycling 리스트(`LazyColumn`/`LazyVStack` + `data`/`keyExtractor`) 또는 `FlatList`/`FlashList`.
- SDK 58: `List.ForEach` children에 element를 직접 넘기지 않는다 (deprecated). `data` + children 함수 사용.
- SDK 58: iOS `Host`는 상단 정렬, `HStack`/`VStack` `spacing` 미지정은 시스템 기본 간격. 이전 레이아웃이 필요하면 `spacing={0}`을 명시한다.
- Android `RNHostView`에는 `style` 대신 `modifiers`.
- 컴포넌트/modifier 시그니처는 추측하지 말고 `expo-ui` skill 또는 v58 문서로 확인한다.

## 아이콘 (중앙 맵)

- 아이콘은 **`src/shared/ui/icons.ts`의 `icons.<의미 이름>`으로만** 쓴다 (한 feature만 쓰는 아이콘은 그 feature의 `model/icons.ts`에 이름으로 정의할 수 있지만, 기본은 공용 맵). 컴포넌트/화면에 `{ ios: ..., android: ... }`를 인라인으로 쓰거나 `@expo/material-symbols`·`assets/icons/*.xml`을 직접 import하지 않는다. 훅 `check-icon-map.sh`가 차단한다.
- 두 플랫폼 모두 Microsoft Fluent System Icons(MIT)의 같은 그림을 쓴다: 선은 `regular`, 채움은 `filled`(2026-12-23 사용자 결정, 토스·SOL·당근도 자기 모양을 쓴다). SF Symbols·Material Symbols는 쓰지 않는다. 색 있는 메뉴 그림은 `color-icons.ts`.
- `icons.ts`는 Android 벡터 XML(`assets/icons/<fluent 이름>.xml` + 같은 이름 `.xml.d.ts`), `icons.ios.ts`는 같은 이름의 96px PNG data 주소다. 이름을 더하면 두 파일에 함께 넣는다(`__tests__/icons.test.ts`). 그리는 부품은 `DecorativeIcon`(`@expo/ui` 트리), `AppIcon`(RN 화면), `IconButton`(버튼)뿐이다: `@expo/ui` iOS `Icon`은 SF Symbol만 그린다.
- 큰 글씨: 글자 옆에서 뜻을 전하는 도구·상태 아이콘(지우기, 비밀번호 보기, 새로고침, 오류·규칙 표시)은 `useInlineIconSize(기본 크기)`로 글자와 함께 커진다(최대 1.5배). 행 끝 쉐브론, 머리 줄 버튼, 탭, 색 메뉴 타일은 고정이다.
- 하단 탭 아이콘은 `NativeTabs` API(`sf`/`md` 이름 문자열)가 달라 `core/navigation/app-tabs/config/tabs.ts`에만 둔다.

## 성능

- 정적 값(Shape, modifier 인자 객체, 색 팔레트, 아이콘 source)은 모듈 스코프 상수로 둔다. 렌더마다 새 객체를 만들면 네이티브 prop diff 비용이 생긴다. (React Compiler가 일부 자동 처리하지만 네이티브 prop 객체는 명시적으로 hoist한다.)
- `Host`는 가능한 한 적게 만들고, 하나의 `Host` 안에서 트리를 구성한다 (권장 원칙. 수치로 검증한 값은 아님).
- 리스트 항목마다 `Host`를 만들지 않는다.
- `useColorScheme()`은 `null`을 반환할 수 있다. `Host`의 `colorScheme`에는 `'light' | 'dark'`로 정규화해서 넘긴다.
- Android 전용 Compose 코드는 `*.android.tsx`에서만 import하고, 기본 파일/iOS 번들에 섞이지 않게 한다.

## 구현에서 확인한 사실 (SDK 58 설치본 소스 기준)

- universal `Text`의 `textStyle.fontSize`는 iOS에서 **고정 크기**(Dynamic Type 미적용), Android에서는 `sp`. iOS에서 크기를 따라가게 하려면 `font({ textStyle })` 모디파이어. 프로젝트의 `NativeText`가 플랫폼 파일로 처리한다. 입력창/버튼에는 `fontSize`를 주지 않는다.
- universal `TextInput`: `value`는 `useNativeState` 객체, `onChangeText`/`onSubmitEditing`/`onFocus`/`ref.focus()` 지원, `secureTextEntry`(iOS `SecureField`), `autoComplete`(iOS `textContentType`, Android Compose contentType), `keyboardType`, `returnKeyType`, `maxLength`. 입력값 전체를 React state로 복사하지 않는다 (필요한 불리언만 상태로 올린다).
- 호스팅된 입력창은 RN의 `TextInputState`(포커스/블러)에 참여한다: `Keyboard.dismiss()`가 동작한다.
- **폼의 마지막 입력란 Return(`returnKeyType="done"`)은 키보드만 내리고 제출하지 않는다. 제출은 버튼으로만 한다**(`onSubmitEditing`을 주지 않는다). 앞 칸의 Return(`"next"`)은 다음 칸으로 포커스를 옮긴다. 이유: iOS SwiftUI `SecureField`에서 Return으로 제출하면 화면이 바뀐 뒤 키보드가 공지 팝업·홈 위에 남았다(iPhone Duo 실측, `dismissKeyboard()`·`KeyboardController.dismiss()`·앱 전체 `resignFirstResponder` 모두 실패). 버튼 제출은 남지 않는다. 예외: 숫자 패드 자동 제출(Return 없음, 인증번호 6자리).
- 키보드/스크롤은 네이티브가 맡는다 (`docs/architecture/responsive-ui.md`). iOS는 SwiftUI 키보드 세이프에어리어, Android는 `imePadding()` 또는 Host의 `useViewportSizeMeasurement`.
- 플랫폼 전용 모디파이어(`@expo/ui/swift-ui/modifiers`, `@expo/ui/jetpack-compose/modifiers`)는 `*.ios.tsx`와 기본 파일 쌍으로 분리해 import한다.
- Android 전용 Compose 모디파이어는 `*.android.tsx`에만 둔다 (기본 파일은 플랫폼 중립 폴백). `native-form-scroll`, `native-text`(iOS), `native-button`(iOS)이 이 패턴이다. 텍스트 줄바꿈은 플랫폼 기본이다: `lineBreak` preset, 줄 수 제한, 말줄임을 문구마다 주지 않는다(2026-12-07 사용자 결정, `docs/architecture/responsive-ui.md`). 예외는 서버가 준 긴 이름뿐이다: 같은 문서의 "긴 이름".
- `NativeText`의 `selectable`(길게 눌러 복사)·`tabular`(고정 폭 숫자)는 iOS `textSelection(true)`/`monospacedDigit()`. 58.2.0 Android에도 `SelectionContainer`·`fontFeatureSettings`가 노출되지 않아 무시된다(Roboto 숫자는 기본이 고정 폭).
- 버튼은 `NativeButton`, 입력창은 `LabeledField`/`NativeField`, 문구는 `NativeText`를 쓴다. `@expo/ui`의 `Button`/`TextInput`/`Text`를 화면에서 직접 쓰지 않는다 (touch target, 라벨, 글꼴 크기 정책이 여기에 모여 있다).
- **버튼 역할(한 화면에 주 버튼 하나)**: 진행·제출(주 행동)은 `filled`(action 빨강), 주가 아닌 긍정 행동(다시 시도 등)은 `secondary`(옅은 빨강 tonal: `actionSurface` 위 `actionText`, 대비 라이트 5.5·다크 7.5, Android `FilledTonalButton`, iOS borderedProminent + tint), 취소·닫기·나중에·뒤로 같은 보조 동작은 `tonal`(회색). 단 키보드 위에 고정되는 입력 폼 footer(비밀번호 변경 등)의 보조 동작은 `text`: 버튼 두 개를 꽉 찬 높이로 쌓으면 작은 화면(iPhone SE)에서 키보드가 올라올 때 입력란이 가려진다(실측). 차단 화면은 `BlockingScreenLayout`의 `primaryAction`으로만 넘긴다(기본 filled). 색 값을 직접 넘기지 않고 variant(역할 이름)로 고른다.
- 폼 오류 UI: 필드 아래 오류는 `LabeledField error`, 폼 전체의 지속 오류는 `FormAlert`. 규칙은 `.claude/rules/feedback-ux.md`.
- **iOS 폭 `'100%'` 함정 (58.0.23, 시뮬레이터로 확인)**: universal `ScrollView`(iOS)는 자식을 일반 SwiftUI `VStack`으로 감싸 그 아래 모든 `width: '100%'`가 무시되고 입력창/버튼이 내용 폭으로 줄어든다. 그래서 `native-form-scroll.ios.tsx`는 `@expo/ui/swift-ui`의 `ScrollView`를 직접 쓴다. SwiftUI `Button` 라벨 안의 `Column`도 퍼센트가 풀리지 않으므로 `native-button.ios.tsx`는 `frame({ maxWidth: Infinity })`로 채운다. 새 폼 화면은 반드시 `NativeFormScroll`을 쓰고, 화면에서 universal `ScrollView`를 직접 쓰지 않는다. `@expo/ui/swift-ui`의 `Background`/`ZStack`/`VStack` 등 universal이 아닌 SwiftUI 컨테이너도 퍼센트 부모를 끊는다(58.0.29 `UniversalPercentageParentBoundary`): 그 바로 아래 universal `Column`의 `'100%'` 자식은 폭 제안을 못 받아 내용 폭으로 줄어든다. `FormColumn`을 이런 컨테이너로 감싸지 않는다(퍼센트를 넘기는 것은 `Host`, universal `Row`/`Column`, SwiftUI `ScrollView`, `Group`뿐).
- `TabScreen`은 네이티브 Stack 헤더가 보이면(`HeaderShownContext`) 위쪽 safe area를 더하지 않는다.
- **폼·시트·설정 화면의 스크롤/텍스트는 `@expo/ui`**: `NativeHost` + `NativeFormScroll` + `NativeText`/`NativeButton`을 쓴다 (`TabScreen`, `ErrorScreen`, `BrandedFormScreen`이 이 패턴). 창 크기 분기용 RN `View` 래퍼는 예외.
- **스위치는 `NativeSwitch`**(`shared/ui/native-switch`): 화면에서 `@expo/ui` `Switch`를 직접 쓰지 않는다. iOS는 universal `Switch`(Host `seedColor`가 tint), Android는 Compose `Switch`의 `colors`(M3 `SwitchColors`)에 브랜드 토큰(켜짐 track `action`·thumb `onAction`, 꺼짐 track `field`·thumb/테두리 `fieldBorder`). universal `Switch`는 `colors`를 넘기지 않아 빨간 seed의 적갈색 primary가 된다(펼친 Fold 실측). 비활성(`disabled`)은 Android에서 라벨 `tone="disabled"`와 M3 사양 불투명도의 disabled 색(`disabledContent` 38%·`disabledContainer` 12%)을 명시한다(기본값은 활성 꺼짐과 거의 같아 보였다). iOS는 SwiftUI `disabled`가 라벨·스위치를 흐리게 한다.
- **설정 목록은 행 하나의 모양**: 설정 화면의 상태·동작·이동·선택 항목은 모두 `InfoRows variant="settings"` 행(페이지는 `TabScreen canvas`, 묶음은 카드 색. 좌우 여백은 행 안쪽이라 누름 표시가 행 전체 폭: Android는 누름 층과 여백 층을 나눈 `PressableRow`/`MenuRow`, iOS는 SwiftUI plain `Button` 하이라이트, 2026-12-06)(라벨 본문색, 현재 값 보조색, 행 전체가 눌림, 끝에 쉐브론 또는 메뉴 표시)으로 그린다. 목록 안에 `NativeButton`(알약)·universal `Picker`(Android는 반 폭 채운 `ExposedDropdownMenuBox`)를 두지 않는다. 그 자리에서 값을 고르는 행은 `menu`(`MenuRow`: iOS SwiftUI `Menu` + inline `Picker` + plain 버튼 스타일, Android M3 `DropdownMenu`를 행 끝 ▾에 붙임), 하위 화면은 `onPress`, 켜기/끄기는 `toggle`(생체 인증 화면도 같은 묶음). 2026-12-04.
- **RN 화면(직접 디자인한 카드 화면, 지금은 홈, 2026-12-02)**: RN `ScrollView`/`View`/`Pressable`과 `AppText`(`shared/ui/app-text`, `NativeText`와 같은 variant 토큰)로 그린다. UI 라이브러리를 쓰지 않는다.
  - `ScrollView`가 화면의 첫 요소이고 `contentInsetAdjustmentBehavior="automatic"`: `NativeTabs`가 이 스크롤 뷰로 탭 다시 누르기(맨 위로)·iOS 자동 인셋·탭 바 최소화를 붙인다. 상단 이름표도 스크롤 내용 안에 둔다.
  - 나란한 행은 `flexDirection: 'row', flexWrap: 'wrap'`(공간이 모자라면 뒤 요소가 아래 줄로), 같은 줄 높이는 기본 `alignItems: 'stretch'`. `isLargeText`·`fontScale` 분기와 폭 추정을 두지 않는다. 큰 글꼴에서 단어·숫자가 중간에서 끊기는 것은 허용이다(2026-12-12 사용자 결정, 웹과 같은 기준): 넘치거나 잘리는 것만 고친다. 줄바꿈을 피하려고 글씨를 줄이거나 칸 수를 글꼴 배율로 바꾸지 않는다(홈 입금 띠는 늘 5칸, 바로가기는 늘 4칸, 2026-12-23 사용자 결정).
  - 문구 옵션은 기본값만(`allowFontScaling` 기본 true). `lineBreakStrategyIOS`·`textBreakStrategy`·`dynamicTypeRamp`·`maxFontSizeMultiplier`를 주지 않는다. Android RN `Text`는 한글을 음절 중간에서 끊을 수 있다(2026-12-02 사용자 수용, 토스와 같음).
  - 누름은 `AppPressable`(`shared/ui/app-pressable`: 버튼 역할·접근성 이름, Android `android_ripple`, iOS는 작은 대상 0.7 투명도·카드와 목록 행은 `highlight`로 `tonal` 바탕). 아이콘만 있는 원형 버튼은 `borderRadius` = 대상 크기 / 2 + `overflow: 'hidden'`(리플이 원 안에만). 아이콘은 `AppIcon`(`shared/ui/app-icon`: 아이콘 맵 `icons.*`를 아이콘 크기의 고정 `Host` 하나에 그림, `matchContents` 없음, 터치·스크린 리더에서 제외).
  - RN 화면 안에 `matchContents` `Host`를 두지 않는다: 창 폭이 바뀌면(접기·펼치기) 높이가 이전 측정값에 남을 수 있다.
- **iOS 둥근 테두리 함정 (시뮬레이터로 확인)**: universal `borderWidth` + `borderRadius`는 둥근 모서리 쪽 테두리가 잘려 나간다. 입력창은 Korpay 디자인의 박스(56 높이, 둥근 16, 휴지 상태 `canvas` 채움, 포커스 흰색 + 1.5 잉크 링, 오류 흰색 + danger 링)다. iOS는 `native-field.ios.tsx`가 최소 높이 `frame` 뒤에 `background(shapes.roundedRectangle)` + `strokeBorder`를 modifier로 적용한다(링을 감싸는 Column은 최소 높이 프레임 때문에 두꺼운 띠로 보인다). Android는 링 색 `Column` 안에 채움 `Row`를 둔 이중 둥근 사각형이다(`native-field-base.tsx`).
- 새 `.ios.tsx`/`.android.tsx` 파일을 추가한 직후 Metro가 기본 파일을 계속 쓰면, 그 파일을 import하는 쪽 파일을 한 번 저장(touch)하거나 `npx expo start --clear`.
- 플랫폼 파일과 기본 파일은 확장자를 같게 둔다(`x.tsx` + `x.android.tsx`). 기본이 `.ts`이고 플랫폼 파일이 `.tsx`면 Metro가 기본 `.ts`를 먼저 골라 플랫폼 파일이 쓰이지 않는다.

- **하단 고정 버튼**: `BrandedFormScreen`/`SheetFormScreen`의 `footer`로 넘긴다 (`NativeFormScroll`이 스크롤 영역 + footer를 한 `Host` 안의 `Column`으로 구성하고, 키보드 위에 둔다. Android는 스크롤에 `weight(1)`, 컬럼에 `imePadding()`). 손쉬운 사용 글꼴(`useWindowLayout().isLargeText`, 배율 ≥ 1.6)에서는 `footer`를 고정하지 않고 스크롤 맨 끝에 둔다: 고정하면 본문 스크롤이 한두 줄만 남고 버튼 글자가 잘렸다(접힌 iPhone Duo AX5 실측). iOS는 낮은 창(높이 < `PINNED_FOOTER_MIN_HEIGHT` 760pt: 펼친·접힌 iPhone Duo, iPhone SE, 가로, 분할 화면)에서도 스크롤 맨 끝에 둔다: iOS는 포커스된 입력란을 키보드 위 끝 기준으로만 보이게 스크롤해, 고정 `footer`가 그 칸을 가렸다(펼친 Duo에서 비밀번호 칸 절반, 실측). SwiftUI `safeAreaInset(edge: .bottom)`은 `@expo/ui` 58에 없다. Android 폼 시트는 고정 유지, Android 전체 화면 폼(`PlainFormScreen`, `fullWindow`)은 같은 낮은 창 규칙(펼친 Fold 616dp에서 포커스된 칸이 고정 버튼 뒤에 절반 가려짐, 2026-12-01 실측). 나란한 버튼 쌍(`SupportContactButtons`)은 글꼴 배율이 아니라 `FitRow`가 내용 폭으로 쌓는다(아래). Android `NativeButton`은 고정 `height(56)`이 아니라 `defaultMinSize(minHeight = 56)`(두 줄 라벨이 잘리지 않게).
- **한 줄에 안 들어가면 쌓는 행은 `FitRow`**(`shared/ui/fit-row`, 로컬 모듈 `modules/fit-row`): iOS SwiftUI `ViewThatFits(HStack, VStack)`, Android 같은 판단의 Compose `Layout`(`Row`의 최대 고유 폭 ≤ 받은 폭이면 `Row`, 아니면 `Column`). `isLargeText`로 `Row`/`Column`을 바꾸거나 `const Line = isLargeText ? Column : Row` 같은 분기를 쓰지 않는다. 남는 폭을 채울 자식은 `Column modifiers={FILL_ROW}`, 짝 버튼은 `FitRow equalWidths` + 칸 `useEqualHeights().cellModifiers`(iOS는 같은 폭 스택 레이아웃이 반반 폭·같은 높이와 "넓은 칸 × 2가 들어가는가" 판단을 맡아 `EqualHeightRow`가 필요 없다). 두 후보가 같은 자식을 그리므로 자식에 `RNHostView`·퍼센트 크기를 두지 않는다. `@expo/ui` `FlowRow`는 `weight` 항목을 최소 고유 폭으로 줄바꿈해 큰 글꼴에서도 쌓이지 않아 쓰지 않는다(`docs/architecture/responsive-ui.md` 1-3). 네이티브 모듈이라 바꾸면 로컬 재빌드.
- **iOS universal `Row`는 자식에게 자기 높이를 제안하지 않는다**(58.0.29 `ParentAwareHStackLayout`: 받은 세로 제안을 그대로 넘김). 그래서 `fixedSize(vertical)` + 자식 `frame(maxHeight: .infinity)`로 높이 맞춤이 되지 않는다 → 나란한 짝은 `EqualHeightRow`(SwiftUI `HStack`으로 한 겹 감쌈)를 쓴다. universal `Column`도 무한 세로 제안에 이상적 높이로 답해, 안쪽 `frame(maxHeight: .infinity)`로는 늘어나지 않는다(면은 `height: '100%'`).
- **자동 완성 노란 배경 없음**: `NativeFieldBase`가 Android 입력란을 `AutofillHighlightOff`(`shared/ui/autofill-highlight-off`, 로컬 모듈 `modules/autofill`의 @expo/ui 뷰: Compose `LocalAutofillHighlightBrush` = 투명, 부모 범위를 그대로 넘김)로 감싼다. Compose 기본 강조색은 고정값이라 테마 속성(`android:autofilledHighlight`, View 전용)으로 바뀌지 않고, @expo/ui 58.1에는 이 설정이 없다. 화면에서 따로 감싸지 않는다.
- 입력창은 `LabeledField`(라벨 + 박스형 `NativeField` + 오류). 비밀번호 보기/숨기기는 눈 아이콘(`PasswordToggle`: `icons.passwordShow`/`passwordHide`)이다. 58.1.0의 iOS `Icon`도 `accessibilityLabel` prop을 무시한다(설치본 소스: "iOS accessibility is not yet wired up"). **아이콘만 있는 버튼은 `IconButton`**(`shared/ui/icon-button.*`: iOS는 `accessibilityLabel` modifier + 버튼 trait + 44pt frame, Android는 44dp 패딩 `Column` + `contentDescription`)을 쓰고, 화면에서 `Icon`에 `onPress`를 직접 주지 않는다. 눌리는 `Row`/`Column`(카드, 행)에는 `modifiers={pressableA11y(label?)}`(`shared/ui/pressable-a11y`)를 준다: iOS는 자식을 한 요소로 합치고 버튼 trait를 더한다(없으면 VoiceOver가 문구를 따로 읽고 버튼임을 모른다). 끝에 컨트롤이 필요하면 `trailing`.
- iOS 아이콘이 `eye`/`eye.slash`처럼 높이가 다르면 토글할 때 행 높이가 바뀐다. 아이콘 컨트롤은 고정 프레임(`PasswordToggle`은 44pt 정사각형)에 넣는다. 버튼 라벨은 `font({ textStyle: 'headline' })`(17pt semibold), 세로 패딩 12pt(버튼 스타일이 약 11pt를 더해 높이 약 57pt, 디자인 56). 텍스트 링크 `LinkText`도 위아래 12pt로 44pt 터치 높이를 맞춘다.
- **인증 단계(sheet) 구성**: 각 단계(`DeviceNotice`/`MethodChoice`/`CodeEntry`)가 `SheetFormScreen`(+`footer`)을 직접 그린다. 머리는 `StepHeader`(아이콘 배지 + 제목 + 한 줄). 채널 선택은 `ListItem` 행(+ `FieldUnderline` 구분선, 세로 여백 `Column`), 코드 입력은 큰 숫자·넓은 자간의 단일 `NativeField`(마지막 자리에서 자동 제출, 상태는 "가득 찼는가" 불리언만).
- **form sheet 그래버**: 아래로 끌어 닫을 수 있는 시트(verify, login-help, notice-popup)만 보인다. iOS는 `sheetGrabberVisible: true`(`core/navigation/root-stack.tsx` `sheetOptions`). Android는 react-native-screens 4.30.1이 이 값을 그리지 않으므로 `SheetGrabber`(`shared/ui/sheet-grabber`, M3 32×4dp, `sheetHandle` 토큰, 접근성 숨김)를 내용이 그린다: `SheetFormScreen grabber`(상단 패딩 안에 겹쳐 제목 위치 불변), 공지 시트는 맨 위 한 줄. 닫을 수 없는 시트는 둘 다 끈다.
- **form sheet 닫기**: 닫을 수 있는 form sheet는 그래버를 보이고, 상단 X 닫기 버튼(`IconButton` + `icons.close`, 44pt)은 **footer에 보이는 닫기 버튼이 없을 때만** 필수다(2026-12-06). X·닫기 버튼은 스와이프 제스처의 한 번 탭 대안(WCAG 2.5.1)이라 보이는 [닫기]가 있으면 충족된다(토스 "내역 선택" 시트도 X 없음). 이 규칙 때문에 X를 새로 더하지 않는다.
- **시트를 열 때는 `openSheet(href)`(`shared/lib/open-sheet`)만** 쓴다(`router.push`로 form sheet 라우트를 직접 열지 않는다). 띄우기 전에 포커스된 입력란을 블러하고 `onBlur`가 올 때까지 기다린다(연타는 무시). 블러는 `Keyboard.dismiss()`: `@expo/ui` 58.1(`keyboard/interop`)이 포커스된 호스팅 입력란의 `blur()`로 보낸다. 라이브러리가 블러 완료를 알려주지 않아 `NativeFieldBase`의 `onBlur`가 `shared/lib/focused-field`의 대기를 끝낸다(최대 300ms). 포커스를 둔 채 띄우면 시트가 닫힐 때 OS가 그 칸에 포커스·키보드를 되돌린다. 값은 유지된다.
- **form sheet 배경**: 항상 단색(`useNativeColors().background`). iOS 26의 투명 form sheet는 Liquid Glass로 그려져 뒤 화면이 글씨 아래로 비쳐 읽기 어렵다 (`core/navigation/root-stack.tsx`의 `*SheetOptions`). 페이지 배경은 시스템 동적 색(`Color.android.dynamic.surface`는 Android 12+에서 연보라)이 아니라 팔레트의 `background`(라이트 흰색, 다크 `#0B0F19`)를 쓴다.
- **Android 실기 확인에서 나온 함정 (에뮬레이터 API 35, 개발 빌드)**:
  - `@expo/ui/jetpack-compose` 컴포넌트의 `modifiers`를 배열 → `undefined`로 바꾸면 Fabric이 `null`을 보내 "Cannot set prop 'modifiers' ... Could not cast dynamic value to ReadableMap" 오류가 난다(네이티브 타입이 non-null 리스트). 조건부일 때는 빈 배열 상수를 넘긴다 (`native-button.android.tsx` `VISIBLE`). universal 컴포넌트는 항상 배열로 바꿔 보내므로 안전하다.
  - 자식 없는 `Column`(높이 + 배경만)은 Compose에서 아무것도 그리지 않는다. 구분선은 `shared/ui/divider`의 `Divider`를 쓴다 (Android는 Compose `HorizontalDivider`).
  - Android `Icon`에 `onPress`를 주면 정확히 `size`짜리 `Box`가 되어, 그 `Icon`에 `padding`을 주면 글리프가 점으로 줄어든다. 터치 영역 패딩과 `onPress`는 감싸는 `Column`에 둔다 (`password-toggle.tsx`).
  - Host의 `seedColor`로 생성되는 Material 색 체계에서는 빨강 seed의 primary가 칙칙한 갈색이 된다. 브랜드 색 버튼은 `colors`를 명시한다 (`native-button.android.tsx`: `containerColor`/`contentColor`).
  - 고정 크기 아이콘 + 배지는 `Column`의 `padding`(아이콘 크기 + 균등 패딩)으로 만든다. 고정 크기 `Column` 안의 `Icon`은 가운데에 오지 않는다 (`step-header.tsx`).
  - form sheet에 **부분 높이 detent(0.7 등)를 쓰면 Android는 레이아웃이 전체 높이로 잡혀 하단 `footer`가 화면 밖에 있다.** Android는 `[1]`(전체 높이)로 한다 (`core/navigation/root-stack.tsx`). 위쪽 여백(M3 72/56dp)은 detent가 아니라 `SheetSurface` 카드가 그린다(`.claude/rules/adaptive-layout.md` 시트 높이). react-native-screens 4.30 Android는 detent가 1보다 작으면 키보드가 열릴 때 시트 자체를 위로 옮겨서(`SheetAnimationCoordinator.computeSheetOffsetYWithIMEPresent`) Compose `imePadding()`과 이중으로 반영될 수도 있다. 또한 Android에서는 `gestureEnabled: false`가 시트 스와이프 닫기를 막지 못했다 (취소 버튼이 아닌 스와이프로 닫히면 챌린지 토큰이 메모리에 남는다: 5분 뒤 자동 폐기).
- **필드 끝 "지우기"**: `ClearButton`. 아이콘 하나(`icons.clear`, 채운 X 원)를 `IconButton`(44pt 터치 영역)으로 그린다. 도형을 겹쳐 직접 그리지 않는다. 비밀번호 칸은 값이 있을 때 `[지우기][눈]`.
