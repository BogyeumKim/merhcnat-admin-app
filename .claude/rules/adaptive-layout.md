---
paths:
  - "src/**/*.tsx"
---

# 폴더블·넓은 창 레이아웃 규칙 (iPhone Duo / Galaxy Fold / 태블릿 / 리사이즈 창)

모든 화면과 컴포넌트는 접힌 폰, **펼친 iPhone Duo·Galaxy Fold**, 태블릿, iOS 27 리사이즈 창(창 폭이 수시로 바뀜)에서 정상이어야 한다.
`.claude/hooks/check-adaptive-layout.sh`(PostToolUse)가 아래 금지 패턴을 자동으로 막는다. 근거: `docs/architecture/responsive-ui.md`.

## 원칙

- **화면 셸 좌우 패딩은 `useSidePadding(셸이 쓰는 최대 폭)`**(`shared/theme`): safe area를 최소값으로 두고 여유가 있을 때만 화면 가운데로 민다(펼친 Duo 한쪽 띠 84pt). `insets.left`/`insets.right`를 셸에서 따로 쓰거나 양쪽 큰 값을 쓰지 않는다. 근거·셸별 최대 폭: `docs/architecture/responsive-ui.md` 1절.
- **기기가 아니라 창 크기로만** 분기한다: `useWindowLayout()`(`isWide`, `isShort`, `fontScale`). 실측: 같은 iPhone Duo에서도 창 폭이 466pt·951pt로 바뀌었다.
- **콘텐츠는 `CONTENT_MAX_WIDTH`(528dp, 좌우 여백 포함)로 가운데 정렬**한다(두 칸 대시보드는 `DASHBOARD_MAX_WIDTH`). 넓은 창에서 입력창·버튼·목록이 창 끝까지 늘어나거나 왼쪽으로 쏠리면 안 된다.
  - 폼/시트/탭 본문: `BrandedFormScreen` · `SheetFormScreen` · `PlainFormScreen` · `TabScreen` → `NativeFormScroll` → `FormColumn`/`FormFooter`가 이미 가운데 정렬한다. 새 화면은 반드시 이 셸을 쓴다.
  - 셸 밖에서 `@expo/ui` 컬럼을 직접 만들면 `useContentWidthModifiers()`(`shared/ui/content-width`)를 `modifiers`로 주고, 부모 `Column`에 `alignment="center"`.
  - RN `View` 래퍼는 `{ width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' }`.
  - 범용 `@expo/ui` `style`에는 maxWidth가 없다. iOS는 `frame({ maxWidth })`, Android는 `width(CONTENT_MAX_WIDTH)`(Compose에 widthIn 미노출, `width`는 부모 제약 안으로 맞춰져 좁은 부모에서는 부모 폭) — `content-width.*`에 이미 있다. 최대 폭 modifier와 패딩은 다른 `Column` 층에 둔다(`ContentColumn`): Android는 `style` 패딩이 사용자 modifier보다 바깥이라 같은 층이면 528 + 패딩이 된다.
- **로그인·인증·차단 화면은 넓은 창에서 2칸, 폰은 한 컬럼**(2026-12-01 사용자 결정, 이전 규칙 "폼·로그인·차단 화면은 한 컬럼(좌우 분할 금지)"을 대체). 대상: `PlainFormScreen` 위에 만든 모든 화면(로그인 `BrandedFormScreen`, 차단 `BlockingScreenLayout`(점검·필수 업데이트·보안 위험·잠김·정지·자동 로그아웃), 비밀번호 변경·임시 비밀번호). 칸 수는 `useWindowLayout().formPanes`(넓은 창 && 낮은 창(`isShort`, 높이 < 520) 아님이면 2. 글꼴 배율은 보지 않는다, 2026-12-06)와 내용(오른쪽에 둘 children이 있는가)으로 셸 `PlainFormScreen` 한 곳에서 정한다. 버튼뿐인 화면(자동 로그아웃, 상세 카드 없는 차단 화면)은 넓은 창에서도 한 컬럼(오른쪽 칸에 버튼 하나만 뜨면 깨져 보인다, 2026-12-01 결정). 화면은 `aside`(왼쪽: 브랜드 히어로·상태 헤더)와 children(오른쪽: 입력란·상세 카드) + `footer`(오른쪽 칸에 속함)만 넘기고 창 크기로 분기하지 않는다. 두 칸은 같은 폭(접힘선이 두 칸 사이), 전체 최대 폭 `FORM_PANES_MAX_WIDTH`, 두 칸 모두 같은 윗선(`asideInset.top`)에서 시작한다. 폼 칸의 네이티브 Host는 칸 수와 상관없이 같은 트리 위치라 접기·펼치기에도 입력값·포커스가 남는다.
- **시트·목록·일반 폼 화면은 창 크기와 상관없이 같은 한 컬럼**이다(2026-11 확정). 넓은 창은 같은 컬럼을 `CONTENT_MAX_WIDTH`로 가운데 둔다.
- **대시보드형 카드 화면(홈)만 넓은 창에서 최대 2칸**(2026-11-30, 근거 `docs/architecture/responsive-ui.md` "1-1. 대시보드 칸 수": M3 expanded 2 pane, Apple Duo 짝수 칸, Shopify 대시보드 같은 폭 2–3칸, 우리 폭에서 3칸은 칸 폭 약 260dp로 카드가 들어가지 않음). 칸 수는 `useWindowLayout().dashboardColumns`(넓은 창(≥ 600, medium·expanded) && 낮은 창(`isShort`, 높이 < 520) 아님 && 손쉬운 사용 글꼴(`isLargeText`, 배율 ≥ 1.6) 아님이면 2, 아니면 1)만 쓴다. 높이 조건은 2026-12-06 사용자 결정(로그인 `formPanes`와 같음): Android 창 크기 클래스·Jetcaster(`calculateScaffoldDirective`)는 창 높이가 compact면 한 칸이고, 회전 허용(`app.json` orientation `default`)이라 휴대폰 가로(높이 약 390)가 2칸이었다. 펼친 Fold(616)·Duo(669)는 2칸 그대로. **손쉬운 사용 글꼴이면 넓은 창에서도 1칸**(2026-12-07 코디네이터 디자인 결정, 2026-12-06 "글꼴 배율 무관"을 대체: Apple HIG는 접근성 크기에서 나란한 배치를 쌓고 M3는 리플로한다. 펼친 Duo AX에서 1/3 칸이 몇 글자 폭이라 단어가 쪼개졌다. 기준 1.6은 iOS 접근성 범주(AX1 RN 배율 약 1.79, 일반 최대 xxxLarge 1.35)와 Android 1.8·2.0을 가른다). 로그인·차단 두 칸(`formPanes`)은 글꼴 배율을 보지 않는다. 두 칸의 폭 비율은 배치 데이터 `HOME_PANE_FLEX[useWindowLayout().widthClass]`가 고른다: expanded(≥ 840) 2:1(supporting pane 2/3 + 1/3), medium(600–839, 펼친 Fold) 1:1(좁은 칸이 너무 좁아지지 않게). RN `View` 행 안 `flex` 비율로 부모 폭을 나눈다(창 폭으로 칸 폭을 계산하지 않음, 화면에서 창 크기로 if 분기하지 않음). 어느 카드가 어느 칸인지는 `features/home/model/home-layout.ts`의 `HOME_CARDS` 표 하나가 정한다(`HomeColumns`, 2026-12-03). 두 칸일 때 최대 폭은 `DASHBOARD_MAX_WIDTH` 1200(`CONTENT_WIDTHS.dashboard`). 로그인·차단 두 칸은 `FORM_PANES_MAX_WIDTH` 1056. 한 칸으로 돌아가면 폼 폭(528)이다. 글자·숫자 크기는 창 폭으로 바꾸지 않는다.
  - 탭 화면 상단 바(홈은 스크롤 안 `HomeHeader`) 같은 셸 밖 RN 행도 본문과 같은 최대 폭으로 가운데 둔다(창 끝까지 늘리지 않는다).
- 막대처럼 남는 폭을 채우는 요소는 폭을 계산하지 말고 유연한 `Spacer`(iOS `Spacer`, Android `weight(1)`)로 둔다(`StepBars`: 라벨·버튼이 자연 폭을 먼저 받는다). 같은 칸을 나란히 늘어놓는 행(OTP 6칸)도 칸 폭을 창 폭으로 계산하지 않는다: 칸마다 `FILL_ROW`(iOS `frame(maxWidth: .infinity)`, Android `weight(1)`)를 줘 부모 콘텐츠 폭을 똑같이 나눈다(창보다 좁은 폼 시트에서 계산이 어긋난다). 겹치는 입력란도 같은 유연 크기로 채운다.
- **RN 화면(홈)의 나란한 짝**은 `flexDirection: 'row', flexWrap: 'wrap'` + 칸 `flexGrow: 1`: 공간이 모자라면 뒤 칸이 아래 줄로 내려가고, 같은 줄 높이는 Yoga 기본 `alignItems: 'stretch'`가 맞춘다(`isLargeText` 분기·폭 추정 없음, 2026-12-02).
- **`@expo/ui` 화면에서 한 줄에 나란한 짝(버튼 쌍)은 높이를 같게 맞추고, 한 줄에 들어가지 않으면 쌓는다**: `FitRow equalWidths`(`shared/ui/fit-row`) + 칸 `useEqualHeights().cellModifiers` + 짝 `slot(i)`(버튼 `NativeButton equalHeight`, 카드 면 `surface`/`surfaceStyle`/`content`). universal `Row` + `FILL_ROW`만 쓰면 한쪽만 두 줄일 때 높이가 어긋난다. 쌓을 때는 맞추지 않는다. `isLargeText` 분기·폭 추정 없음(2026-12-02). (`SupportContactButtons`. 홈 타일·바로가기는 RN `flexWrap`으로 바뀌었다, 근거 `docs/architecture/responsive-ui.md` 1-3).
- **탭 바**: Android `NativeTabs`(expo-router 58, react-native-screens 4.30)는 Material `BottomNavigationView`만 쓴다. 내비게이션 레일/adaptive navigation suite 옵션이 없다(iOS만 `sidebarAdaptable`/`preferredPlacement`). 넓은 창에서도 하단 탭을 그대로 두고, JS 레일/커스텀 탭 바를 만들지 않는다(`bottom-tabs.md`).
- **헤더 없는 전체 화면의 위쪽 여백은 `useScreenTopInset()`**(`shared/lib`)을 쓴다. 창 모드에서는 왼쪽 위 창 컨트롤(●●●)이 safe area top만으로는 로고/제목과 겹친다.
  - 헤더 없는 RN 스크롤 화면(홈)은 상태 표시줄 영역에 보호 막(위 여백 높이, 페이지 배경색, `position: 'absolute'`, `pointerEvents: 'none'`, 스크롤 뷰 뒤 형제)을 둔다(Android edge-to-edge system bar protection). 래퍼 패딩만으로는 펼친 Fold에서 스크롤된 카드가 시계·아이콘 아래에 그려졌다(2026-12-04, `docs/architecture/responsive-ui.md` 1-4).
- **폼 시트**(`presentation: 'formSheet'`)는 넓은 창에서 시트 폭이 창보다 좁거나 넓을 수 있다. 시트 내용은 `SheetFormScreen`(→ `FormColumn` 가운데 정렬)으로만 그린다. 창 폭으로 시트 내용 폭을 계산하지 않는다(iOS는 `frame(maxWidth)`가 실제 시트 폭을 따른다). 좌우 safe area도 창 기준 `useSafeAreaInsets()`를 시트에 쓰지 않는다(창 가장자리 인셋이 시트 안쪽 여백이 되어 한쪽으로 쏠렸다, 펼친 Duo 실측): `SheetFormScreen`은 네이티브 `SafeAreaView`(시트 실제 프레임 기준)를 쓴다.
- **시트 폭(플랫폼 관례, 창 폭 + 플랫폼으로만 분기)**: iOS는 네이티브 page sheet(넓은 창에서 시스템이 가운데 카드로 띄움, 손대지 않는다). Android는 M3 바텀 시트: 창 폭이 `SHEET_MAX_WIDTH`(640dp, M3 `BottomSheetDefaults.SheetMaxWidth`)보다 넓으면 640dp로 가운데. react-native-screens 4.30.1 Android 시트는 최대 폭·위 여백 옵션이 없어(CoordinatorLayout + BottomSheetBehavior, 항상 창 전체 폭) `sheetOptions(…, floating)`이 **Android에서는 창 폭과 상관없이** 네이티브 시트를 투명·`sheetElevation: 0`으로 두고, 내용의 `SheetSurface`(`shared/ui/sheet-surface`)가 카드(배경·위쪽 모서리 28, 최대 640)를 그린다. 닫을 수 있는 시트는 카드 바깥(양옆·위 여백) 탭으로 닫힌다. 시트 내용은 반드시 `SheetFormScreen` 또는 `SheetSurface` 안에 둔다. 폰(≤640)은 카드가 시트 폭을 꽉 채운다.
- **시트 높이: 전체 높이 시트도 창 맨 위까지 올리지 않는다(위 여백 `useWindowLayout().sheetTopGap`).** 값은 M3 바텀 시트 사양: 창 맨 위에서 72dp, 창 폭 > 640dp면 56dp(`SHEET_TOP_GAP`). 근거·출처: `docs/architecture/responsive-ui.md` "폼 시트 높이".
  - iOS: `prefersFullSheet`일 때 detent는 `[useWindowLayout().fullSheetDetent]`(숫자)다. large detent(1)의 위 끝은 위 safe area + 약 10pt라 상태 표시줄이 위에 있는 휴대폰은 1 그대로(시스템이 뒤 화면을 남긴다), 위 인셋이 0인 창(접힌·펼친 iPhone Duo)은 1이면 창 맨 위 8pt까지 올라와서 여백만큼 줄인 비율(펼친 Duo 0.92, 접힌 0.9)이 된다. 1보다 작은 detent의 iOS 시트는 아래 모서리도 둥근 떠 있는 카드로 그려진다(실측). `[1]`을 직접 쓰지 않는다(단계별로 detent를 바꾸는 `useVerifyFlow`도 같은 값을 써야 한다).
  - Android: 네이티브 detent는 `[1]` 그대로(부분 detent는 `footer`가 화면 밖), `SheetSurface fill`이 카드에 위 여백(`sheetTopGap` − 시트 위 끝 위치, 시트 실제 높이를 재서 계산)을 준다. 부분 detent로 이미 낮은 시트에는 더하지 않는다.
  - 여백 0: `isShort`(휴대폰 가로·분할 화면. iOS도 compact height에서는 시트를 전체 화면으로 띄운다)와 `isLargeText`(손쉬운 사용 글꼴, 배율 ≥ 1.6). 이때는 여백보다 내용이 보이는 높이가 우선이다.
  - 연 채로 접기/펼치기·글꼴 변경: 두 플랫폼 모두 렌더마다 다시 계산되어 따라간다.
- Android universal `ScrollView`는 폭 지정이 없으면 느슨한 제약을 받아 내용 폭으로 줄고 왼쪽에 붙는다(그 아래 `'100%'`는 정확한 폭에서만 풀린다). `NativeFormScroll`(Android)은 스크롤에 `fillMaxWidth()`를 줘 본문이 푸터와 같이 가운데 오게 한다.
- 로고 이미지는 `BrandLogo`처럼 **폭을 명시**한다. 높이+비율+`maxWidth: '100%'`만 주면 내용 크기를 따르는 부모에서 폭이 0이 되어 사라진다.

## 금지 (훅이 차단)

- `Dimensions.get()`(창 크기 변화에 갱신 안 됨) → `useWindowLayout()`/`useWindowDimensions()`. 예외: `use-screen-top-inset.ts`의 화면 크기 비교(.ts).
- 기기 종류/모델 분기(`deviceType`, `modelName`, `isTablet` …).
- 300dp 이상 고정 `width`.
- `screens/`에서 universal `ScrollView` 직접 사용.

## 화면 완료 전 체크리스트

| 시나리오 | 확인 |
| --- | --- |
| 접힌 폰 / 320dp 좁은 창 | 잘림·가로 스크롤 없음 |
| 펼친 iPhone Duo·Galaxy Fold(세로/가로) | 로그인·인증·차단 화면은 왼쪽 안내·오른쪽 폼 2칸(큰 글꼴도 2칸, 높이 < 520이면 1칸), 시트·목록은 폰과 같은 한 컬럼이 가운데 최대 폭, 대시보드(홈)는 두 칸(높이 < 520이거나 손쉬운 사용 글꼴이면 1칸, expanded 펼친 Duo 2/3 + 1/3, medium 펼친 Fold 1:1), 한쪽 쏠림 없음, 로고/제목 표시 |
| 폼 시트를 펼친 상태에서 열기 | 시트 안 내용 가운데(본문·푸터 같은 축), 버튼이 시트 폭을 넘지 않음. Android는 시트가 640dp 가운데 카드. 시트 위 끝이 창 맨 위에 붙지 않음(56/72dp) |
| 폼 시트 + 글꼴 최대(iOS AX5, Android 2.0) | 위 여백 없음, 하단 버튼이 스크롤 맨 끝(고정 아님), 나란한 버튼은 세로로 쌓임, 잘린 글자 없음 |
| iOS 27 창 모드, 창 크기 조절 | 창 컨트롤과 겹침 없음, 크기 바꿔도 입력값 유지 |
| 접기↔펼치기 전환 | 레이아웃 재구성, 입력 중 텍스트 유지 |
| 큰 글꼴 / 가로 / 다크 | `responsive-ui.md` 체크리스트 |

## iPhone Duo 시뮬레이터 확인 방법

- `xcrun simctl io screenshot`은 Duo에서 검은 화면만 나온다(Duo는 화면 표면이 2개라 비활성 표면을 찍음). **`expo-device-hub`(devDependency)에 포함된 `serve-sim`으로 찍는다.**
  - 스트림 시작: `node node_modules/expo-device-hub/vendor/serve-sim/dist/serve-sim.js -p 3200 --single-device <udid> <udid>`
  - 캡처: `curl -s -X POST -H 'content-type: application/json' -d '{}' -o shot.png localhost:3200/api/screenshot` (현재 접힘 상태의 실제 화면)
  - 접기/펼치기: `serve-sim.js hinge fold|half|unfold -d <udid>`, 현재 각도는 `hinge -d <udid>`
- 탭/입력은 **`agent-device`**(`npx -y agent-device open <bundleId> --platform ios --udid <udid> --foreground` → `snapshot -i`, `press @eN --settle`, `fill @eN <text>`, `keyboard status`, `screenshot <path>`, `fold open|closed`)로 한다. 접근성 트리(ref)로 누르므로 좌표가 필요 없고 Duo에서 동작한다(2026-11-22 확인). `serve-sim.js tap|type`은 `event-log`에만 기록되고 Duo 앱에는 반영되지 않는다. 사람이 Device Hub(http://localhost:3400)로 같은 기기를 쓰는 중이면 CLI 조작을 멈추고 먼저 묻는다.
- 화면 치수: 접힘 466×678pt(오른쪽 카메라 영역 safe area 84pt), 펼침 951×669pt.
- 실제 값이 필요하면 `console.log` → `xcrun simctl spawn <udid> log show --info --predicate 'eventMessage CONTAINS "..."'`. 확인하지 못한 항목은 보고한다.
