# 반응형 UI · 시스템 글꼴 · 키보드 · 로고

로그인 화면(`BrandedFormScreen`)에서 구현하고 이후 모든 화면의 기준으로 삼는다. 근거는 설치된 `@expo/ui`/Expo 소스, 공식 문서, 시뮬레이터·에뮬레이터 실측이며, 기기 확인이 안 된 항목은 "미확인"으로 표시했다.

## 요구사항 (사용자)

- 가로/세로, Galaxy Fold·iPhone 접이식(문서상 "iPhone Duo")에서 최적화. flex/grid 같은 실무 레이아웃.
- 작은 화면(iPhone SE/mini 등)에서도 깨지지 않음.
- 시스템 글꼴 크기를 최대로 키워도 글자가 잘리지 않고 아래로 흘러내림.
- 입력 중 키보드가 입력창을 가리지 않음.

## 1. 레이아웃은 "기기"가 아니라 "창 크기"를 본다

- `useWindowLayout()`(`shared/theme/layout.ts`): 넓은 창 기준 **600dp**(`isWide`, Material window size class compact/medium 경계. 일반 지식, 이번 세션에서 문서 재확인 안 함), `isShort`(높이 < 520), `fontScale`. (840dp `expanded` 구분·가로 여부 값은 읽는 곳이 없어 2026-12-02 삭제)
- **칸 수 규칙(2026-12-01 갱신): 시트·목록·일반 폼 화면은 모든 창에서 한 컬럼, 로그인·인증·차단 화면은 넓은 창에서 2칸(아래 1-2), 대시보드형 카드 화면(홈)은 넓은 창에서 2칸(아래 1-1).**
- **로그인·인증·차단 화면은 넓은 창에서 2칸, 폰은 한 단**(2026-12-01 사용자 결정. 이전 "모든 창에서 한 단, 좌우 분할 폐기"(2026-11)를 대체). 상세 1-2. 위쪽 여백은 `useHeroTopSpacing()`(넓은 창은 창 높이의 10%, 최소 `spacing.xl`). 화면 컴포넌트는 공용 셸만 조합하고 창 크기로 분기하지 않는다. 로고는 모든 셸이 `BrandLogoHost`(`shared/ui/brand-logo`) 하나로 그린다.
- 콘텐츠 최대 폭은 `FormColumn`/`FormFooter`가 iOS `frame(maxWidth)`, Android 계산 `width()`로 강제한다(범용 style에 maxWidth 없음). 폼 시트도 같은 컬럼이라 넓은 시트에서 왼쪽으로 쏠리지 않는다.
- **화면 셸 좌우 패딩은 `useSidePadding(최대 폭)`**(`shared/theme/layout.ts`, 계산은 `side-padding.ts`, 2026-12-12. 같은 날의 `sideInset` = 양쪽 큰 값을 대체): safe area는 최소값이고, 콘텐츠(최대 폭, 좌우 여백 포함)가 화면 가운데에 올 여유가 있을 때만 작은 인셋 쪽을 더 민다. 작은 쪽에 더하는 값 = `min(|left − right|, spare)`, `spare = max(0, 창 폭 − left − right − 최대 폭)`(CSS `max(env(safe-area-inset-*), …)`와 같은 생각, 기기·플랫폼 분기 없음, `__tests__/layout.test.ts`). iPhone Duo는 상태 표시줄 띠가 한쪽에만 있어 인셋이 left 0·right 84다(실측). 양쪽 큰 값을 쓰면 펼친 Duo의 가운데 정렬은 맞지만 접힌 Duo에서 빈 쪽 84pt를 버려 본문이 약 298pt였고, 인셋을 그대로 쓰면 펼친 Duo에서 528 폼이 42pt 쏠렸다(사용자 지적). 셸별 최대 폭:
  - 홈 `CONTENT_WIDTHS[dashboard|form]`, `TabScreen` `CONTENT_WIDTHS[contentWidth]`, `ErrorScreen` 폼 폭, 필수 공지 다이얼로그 400 + 좌우 여백(막 안 패딩, 다이얼로그 폭도 그 안에서 계산).
  - 홈 두 칸 대시보드도 최대 폭 0(늘 양쪽 같게): 창을 채우는 두 칸에 인셋을 그대로 주면 펼친 Duo에서 카드가 화면 기준 24/108로 쏠렸다(사용자 지적).
  - `PlainFormScreen` 한 컬럼은 폼 폭. 두 칸은 최대 폭 0(늘 양쪽 같게): 나눔선이 화면 가운데(폴더블 접힘선)에 있어야 한다(1-2). 창을 채우는 두 칸에 인셋을 그대로 주면 펼친 Duo에서 나눔선이 433.7pt(접힘선 475.5)에 왔다(실측).
  - `WebScreen`은 웹이 가운데 두는 가장 좁은 틀(`Page` `max-w-2xl` = 42rem) × 16 × `fontScale`(웹은 `prefs.fontScale`을 루트 글꼴 크기로 적용해 rem 폭도 커진다). 더 넓은 탭 루트(64rem)는 이 틀을 채우므로 어떤 웹 화면이든 화면 가운데다.
  - 결과(실측 2026-12-12, Duo): 펼침 — 로그인 두 칸 84/84(나눔선 475.7), 설정·홈 1칸(AX)·웹 기본은 콘텐츠 좌우 여백 같음(235.7/235.3, 웹 108.6/108.6). 홈 두 칸은 양쪽 같게(84/84, 카드 108–843). 접힘 — 인셋 그대로(로그인·홈·설정·웹 본문 0–382, 카드 16–366).
  - 시트(`SheetFormScreen`)는 그대로 네이티브 `SafeAreaView`를 쓴다(창 기준 인셋을 쓰지 않는다).
- iOS 27 리사이즈 창 모드에서는 왼쪽 위 창 컨트롤이 safe area top만으로는 로고와 겹쳐 `useScreenTopInset()`이 24pt를 더한다. 화면을 꽉 채운 창(접힌/펼친 iPhone Duo)은 더하지 않는다.
- iPhone Duo 치수: 접힘 466×678pt, 펼침 951×669pt. 로그인은 접힘 한 컬럼, 펼침 2칸. 폼 시트는 펼친 화면에서 가운데 떠 있는 카드로 뜬다.
- 로그인 로고·문구(`BrandHero`)는 한 컬럼에서 폼 스크롤 **안** 첫 요소다(2026-11 변경, 두 칸에서는 왼쪽 칸). 큰 글꼴에서도 숨기지 않고 폼과 함께 스크롤된다. 로고는 장식이라 고정 크기, 문구는 시스템 글꼴을 따라 줄바꿈. 기본 글꼴에서는 이전(스크롤 밖 고정)과 위치·높이가 같아 스크롤이 생기지 않는다(iPhone SE·접힌/펼친 Duo·Pixel 8·Fold 실측). 숨기는 경우는 기본 글꼴의 `isShort`(높이 < 520: 가로 폰, 분할 화면)뿐이다. 손쉬운 사용 글꼴(`isLargeText`)에서는 낮은 창이어도 보인다. 키보드가 떠도 빼지 않는다: 포커스 중 같은 네이티브 트리에서 앞 형제를 빼면 Android(Gboard)에서 입력란 포커스가 풀려 키보드가 바로 닫혔다.
- 로그인 화면에는 앱 버전 줄이 없다(2026-11 삭제). 버전은 설정 화면에서 본다.
- 높이를 `height`로 고정하지 않는다. 폼은 `ScrollView`(네이티브) 안에 있어 어떤 높이에서도 도달 가능하다.
- `app.config.ts`의 `orientation`을 `default`로 풀었다 (세로 고정이면 가로/펼침 레이아웃을 쓸 수 없다). SDK 58 changelog: iOS 27 SDK로 빌드하면 앱이 리사이즈 가능해지고 `ScreenOrientation.lockAsync`가 무효일 수 있다 → **어떤 크기에서도 깨지지 않아야 한다**.
- 힌지: SDK 58의 `expo-hinge`는 각도와 상태(closed/partiallyOpen/fullyOpen)만 주고 접는 선 영역은 주지 않으며, 문서가 "Use hinge state for interactions and effects, not for layout"라고 적는다(2026-12-06 확인). 도입하지 않았다(반쯤 접힘 처리는 `docs/pending-decisions.md` T3 보류). 컨트롤을 힌지 위에 걸치지 않게 하는 처리(Android 접이식 posture)는 **미구현/미확인**.

### 1-2. 로그인·인증·차단 화면 두 칸 (2026-12-01 사용자 결정)

- 대상: `PlainFormScreen`을 쓰는 모든 화면. 로그인(`BrandedFormScreen`), 차단(`BlockingScreenLayout`: 점검·필수 업데이트·보안 위험 기기·잠김·정지·자동 로그아웃), 비밀번호 변경(임시·만료·설정). 2단계 인증(`/verify`)·도움말은 시트라 지금 규칙(한 컬럼) 그대로다.
- 칸 수: `useWindowLayout().formPanes` = 넓은 창(`isWide`) && `!isShort`(높이 < 520: 휴대폰 가로·분할 화면이 아님)이면 2, 아니면 1. 대시보드 `dashboardColumns`와 같은 규칙(2026-12-06). 기기 모델·화면별 임계값 없음.
- 내용 규칙: 오른쪽 칸에 둘 본문(children: 입력란·상세 카드)이 없으면 넓은 창에서도 한 컬럼이다(셸이 `Children.toArray(children)`로 판단, 화면별 플래그 없음). 자동 로그아웃·상세 없는 차단 화면은 오른쪽 칸에 버튼 하나만 떠 깨져 보였다(펼친 Fold·Duo 실측, 2026-12-01 결정).
- 배치: 왼쪽 = `aside`(로그인은 로고 + 문구, 차단은 로고 + 상태 배지·제목·설명, 비밀번호 변경은 상태 헤더), 오른쪽 = children(입력란·상세 카드) + `footer`(주 버튼). 두 칸은 같은 폭(펼친 Fold·Duo의 접힘선이 두 칸 사이에 온다, Apple Duo 짝수 칸 권고와도 같다)이고 전체 최대 폭은 `DASHBOARD_MAX_WIDTH`(한 칸 ≈ 한 컬럼 폼 폭 528). 칸 사이는 각 칸의 좌우 여백(lg)이 만든다.
- 세로 정렬: 두 칸 모두 같은 윗선에서 시작한다(왼쪽 첫 요소와 오른쪽 첫 입력란이 `asideInset.top`). 오른쪽 칸은 키보드·고정 푸터를 맡는 네이티브 스크롤이라 세로 가운데에 둘 수 없고, 왼쪽만 가운데에 두면 두 칸 시작 높이가 어긋났다(펼친 Fold 실측). 왼쪽 칸도 네이티브 스크롤이라 넘치면 따로 스크롤된다.
- 구현: 셸 하나(`PlainFormScreen`)가 RN `View` 행 안에 칸마다 `NativeHost` + `NativeFormScroll`을 둔다. 폼 칸 Host는 칸 수와 상관없이 같은 트리 위치이고 `NativeFormScroll`도 `footer` 위치(고정/스크롤 끝)와 상관없이 본문까지 같은 트리라, 접기·펼치기로 칸 수가 바뀌어도 입력값·포커스가 남는다(iPhone Duo 접힘에서 아이디 입력 → 펼침, 실측).
- 키보드: 폼 칸은 한 컬럼과 같은 `NativeFormScroll`. Android도 전체 화면 폼(`fullWindow`)은 낮은 창(< `PINNED_FOOTER_MIN_HEIGHT`)에서 `footer`를 스크롤 끝에 둔다: 펼친 Fold(616dp)에서 고정 버튼 + 키보드가 남긴 스크롤 높이가 입력란 하나보다 작아 포커스된 비밀번호 칸이 절반 가려졌다(2026-12-01 실측, 한 컬럼이던 이전에도 같은 높이). 시트는 Android 고정 유지.
- 확인: 펼친 Fold(816×616dp) 로그인·키보드·점검·잠김·비밀번호 변경·자동 로그아웃(한 컬럼)·글꼴 1.3(2칸)·2.0(1칸), 창을 폰 크기로 줄이면(`wm size`) 이전과 같은 한 컬럼. 펼친 Duo 로그인·키보드·잠김·자동 로그아웃(한 컬럼), 접힌 Duo 한 컬럼. 에뮬레이터는 `adb emu fold`를 지원하지 않아 실제 Fold 접기·펼치기는 미확인.

### 1-1. 대시보드 칸 수 (2026-11-30 조사·결정, 2026-12-03 갱신)

**2026-12-06 2차 갱신(사용자 결정)**: 대시보드도 높이 < 520(`isShort`)이면 1칸(`formPanes`와 같은 규칙). 근거: Android 창 크기 클래스 가이드와 Jetcaster(`calculateScaffoldDirective`)는 창 높이가 compact면 한 칸으로 줄인다. 앱이 회전을 허용해(`app.config.ts` orientation `default`) 휴대폰 가로(높이 약 390)가 2칸이었다. 펼친 Fold(616)·Duo(669)는 2칸 그대로.

**2026-12-06 갱신(사용자 결정)**: 칸 수는 창 폭만 본다(넓은 창 ≥ 600이면 2칸, 글꼴 배율 무관). 이전의 "큰 글꼴(배율 ≥ 1.6)이면 1칸"을 없앴다: Android 창 크기 클래스 문서는 레이아웃을 창 크기로만 정하고, 큰 글꼴에서 줄이 바뀌는 것은 괜찮다(사용자). 로그인·차단 두 칸(`formPanes`)도 같고, 높이 < 520이면 1칸은 유지(Android 문서도 낮은 높이에서 두 칸이 실용적이지 않다고 본다). 홈 카드의 글은 `numberOfLines`·고정 폭이 없어 줄바꿈된다.

**2026-12-23 갱신(사용자 결정)**: 2026-12-07에 넣었던 "손쉬운 사용 글꼴이면 홈 1칸"을 없앴다. 칸 수는 글꼴 배율을 보지 않는다.

**2026-12-03 갱신**: 칸 수 규칙은 그대로(당시: 넓은 창 ≥ 600이고 큰 글꼴이 아니면 2칸). 두 칸의 폭 비율만 창 폭 클래스로 달라진다(배치 데이터 `HOME_PANE_FLEX`, `useWindowLayout().widthClass`): expanded(≥ 840) 넓은 칸 2/3 + 좁은 칸 1/3(Android canonical supporting pane 약 70/30, Shopify 관리자 2/3 + 1/3), medium(600–839, 펼친 Fold 816dp) 1:1(Material은 medium에서 1~2단 허용. 2:1·3:2면 좁은 칸이 약 220–250dp). 전체 최대 폭 1200. 카드 배치는 `features/home/model/home-layout.ts` 표 하나(`docs/architecture/home-menu.md` "홈 표준안"). 같은 날 잠시 "두 칸은 expanded부터"로 바꿨다가 펼친 Fold에서 528 한 칸 양옆이 크게 비어(기기 확인) 되돌렸다.

**2026-12-23 갱신(홈 재설계)**: 홈 두 칸의 expanded 비율은 3:2, 칸 사이는 24(medium 1:1은 그대로). 카드 안 격자는 늘 바로가기 4칸, 정산 요일 5칸이고 큰 글꼴의 글자는 칸 안에서 줄바꿈된다(글꼴 배율로 칸 수를 바꾸던 `gridColumns`는 삭제).

결론: **최대 2칸**. `useWindowLayout().dashboardColumns`가 넓은 창(`isWide`, 폭 ≥ 600dp)이고 높이 ≥ 520(`!isShort`)이면 2, 아니면 1이다(2026-12-06부터 글꼴 배율 무관·높이 조건 추가). 두 칸일 때 본문 최대 폭은 `DASHBOARD_MAX_WIDTH`(= `CONTENT_MAX_WIDTH` × 2 = 1056dp): 한 칸이 한 컬럼 화면과 거의 같은 폭이 되고 큰 태블릿·외부 화면에서도 카드가 한없이 넓어지지 않는다.

| 근거 | 내용 |
| --- | --- |
| Android 창 크기 클래스 | compact < 600(폰), medium 600–839(대부분의 펼친 폴더블 세로, 태블릿 세로), expanded 840–1199(태블릿 가로, 펼친 폴더블 가로). 레이아웃 결정은 기기가 아니라 창 폭으로 한다. https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes |
| Android/M3 canonical "feed" | 카드 피드는 "한 칸 스크롤에서 여러 칸으로" 늘어나고 칸 수는 카드 최소 폭으로 정한다(`GridCells.Adaptive(minSize)`). https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts |
| M3 pane 수(SAP Fiori for Android 정리) | compact 1 · medium 1 · expanded 2 · large 2 · extra-large 2–3. 3칸은 1600dp 이상(데스크톱)부터. |
| Samsung One UI 큰 화면 | 600dp부터 큰 화면 레이아웃, Z Fold는 세로·가로 모두 medium(600–839). 폰 레이아웃을 그대로 늘리지 말고 그리드를 조정해 더 많은 정보를 보이라고 한다. https://developer.samsung.com/one-ui/largescreen-and-foldable/large_screen_layout.html |
| Apple "Designing for iPhone Duo" | 바깥 화면은 compact, 안쪽 화면은 regular 폭으로 설계하고 레이아웃을 새로 만들지 말고 넓힌다. **그리드는 짝수 칸**을 권장한다(접힌 각도에서 힌지 양쪽으로 깨끗이 나뉨). 텍스트·컨트롤 크기는 바꾸지 않는다. https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo |
| Shopify App Design Guidelines | 대시보드 같은 페이지는 "두 칸 또는 세 칸 같은 폭 열", 상하 관계 없는 홈에 주/보조 두 칸을 쓰지 말라. 3칸은 데스크톱 관리자 폭 기준. https://shopify.dev/docs/apps/design/layout |
| Stripe Dashboard 앱 | iPhone 전용, iPad 최적화 없음(공식 지원 문서). 참고할 태블릿 다칸 레이아웃이 없다. https://docs.stripe.com/dashboard/mobile |

우리 폭에 대입: 펼친 Galaxy Fold 에뮬레이터 816dp(medium), 펼친 iPhone Duo 951pt에서 한쪽 상태 표시줄 띠 84pt를 빼면 약 867pt(창 폭으로는 expanded, 두 칸 대시보드는 창을 채워 인셋 그대로, 위 `useSidePadding`). 좌우 여백 + 칸 사이 12를 빼면 칸 폭은 Fold 약 386dp, Duo 1:1 기준 약 400pt로 폰 한 컬럼(360–430)과 같다. 3칸이면 약 250–270dp로 홈 카드의 최소 폭(7일 막대 7칸, "36,480,000원" 20sp 굵게, 라벨 | 값 행)보다 좁고, Apple의 짝수 칸 권고와도 맞지 않는다. 600dp 창이면 칸 폭이 약 280dp라 입금 예정·이번 달 타일은 칸 안에서 위아래로 쌓는다(`SummaryTiles`: 반반 나란히는 아래 1-3의 최소 폭 이상에서만).

구현(2026-12-02 RN 홈): `features/home/components/home-columns.tsx`의 `HomeColumns`가 `start`/`end` 두 묶음을 받아 1칸이면 이어 쌓고, 2칸이면 RN `View` 행 안에 `flex: 1` 칸 두 개(폭 계산 없음, `alignItems: 'flex-start'`로 칸 높이 맞추지 않음)로 둔다. 폰 카드 순서 = 왼쪽 칸 + 오른쪽 칸이라 읽는 순서가 같다. 홈 화면은 스크롤 내용 컬럼(상단 이름표 포함)을 `CONTENT_WIDTHS[dashboard|form]` 최대 폭으로 가운데 둔다. 글자·숫자 크기는 창 폭에 따라 바꾸지 않는다. Fold 실측(2026-11-30): 펼침 2칸, 접힘 폭(344dp) 1칸, 펼침 + 글꼴 2.0은 528 가운데 1칸.

### 1-3. 나란한 짝의 높이와 금액 줄바꿈 (2026-12-01, 홈은 2026-12-02 RN으로 대체)

- **홈(RN, 2026-12-02)**: 나란한 행(요약 타일, 자주 쓰는 기능 칸, 고객센터 버튼 쌍, 라벨 | 값, 제목 | 링크)은 `flexDirection: 'row', flexWrap: 'wrap'`이다. 뒤 요소는 한 줄에 다 들어가지 않으면 아래 줄로 내려간다(토스와 같음). 칸은 `flexGrow: 1`로 남는 폭을 나누고, 같은 줄의 높이는 Yoga 기본 `alignItems: 'stretch'`가 맞춘다(`EqualHeightRow`·`useEqualHeights`·`tile-metrics` 폭 추정은 홈에서 쓰지 않는다). 줄바꿈 판단은 각 칸의 내용 한 줄 폭(flex-basis auto) 기준이라, 보조 문구가 긴 타일은 이전 폭 추정보다 일찍 쌓일 수 있다. 아래 항목은 `@expo/ui` 화면(`SupportContactButtons` 등)의 방식이다.

- **한 줄에 나란한 짝(버튼 [카카오톡][전화], 홈 요약 타일, 바로가기 칸)은 높이가 같다**: 짧은 쪽이 긴 쪽 높이까지 늘어난다. `useEqualHeights()`(`shared/ui/equal-heights`)의 칸·짝 값을 `FitRow`(아래) 안에서 쓴다.
  - iOS: SwiftUI 표준 `HStack.fixedSize(vertical: true)` + 칸 `frame(maxHeight: .infinity)`. universal `Row`(58.0.29 `ParentAwareHStackLayout`)는 받은 세로 제안(fixedSize 아래 nil)을 그대로 자식에게 넘겨 칸이 늘어나지 않았다(접힌 Duo 실측) → `EqualHeightRow.ios`가 universal `Row`를 SwiftUI `HStack` 한 겹으로 감싼다(칸 안 `'100%'`는 universal `Row`가 계속 푼다). 카드 면은 `height: '100%'`(배경 안쪽에서 풀림), 버튼은 라벨 `frame(maxHeight: .infinity)`.
  - Android: Compose 표준 `Row(Modifier.height(IntrinsicSize.Min))` + `fillMaxHeight()`가 정답이지만 @expo/ui 58.0.29는 `IntrinsicSize`를 `width`에만 받는다(`height`는 dp만, `matchParentSize`는 `Box` 안 전용). 그래서 짝마다 *내용*의 높이를 `onSizeChanged`로 받아 가장 큰 값을 면의 `defaultMinSize(minHeight)`로 준다(측정은 안쪽, 최소 높이는 바깥이라 되먹임 없음, 줄바꿈이 풀리면 작아짐).
  - 쌓을 때(손쉬운 사용 글꼴, 좁은 칸)는 맞추지 않는다. 홈 두 칸(`HomeColumns`)은 칸마다 카드를 쌓는 배치라 맞추지 않는다.
- **`@expo/ui` 화면의 "한 줄에 안 들어가면 쌓기"는 `FitRow`(`shared/ui/fit-row`, 로컬 모듈 `modules/fit-row`, 2026-12-02 사용자 결정)**: 고객센터 버튼 쌍(`SupportContactButtons`), 라벨 | 값(`InfoRows`), 남은 시간 + 다시 받기(`ExpiryRow`), 인증 수단 이름 + "최근 사용" 배지(`MethodChoice`). 이전에는 `isLargeText`(배율 ≥ 1.6)로 `Row`/`Column`을 바꿨다. 이제 글꼴 배율이 아니라 **내용이 실제로 한 줄에 들어가는가**로 정한다(토스·RN 홈 `flexWrap`과 같은 동작): 기본 글꼴 레이아웃은 그대로, 큰 글꼴·긴 언어·좁은 창에서 저절로 쌓인다.
  - iOS: SwiftUI 표준 `ViewThatFits(in: .horizontal) { HStack; VStack }`. 후보의 이상적 폭(글이 한 줄일 때)이 받은 폭에 들어가는 첫 후보를 고른다. 두 스택 모두 `fixedSize(vertical: true)`라 칸 `frame(maxHeight: .infinity)`가 같은 높이 맞춤을 그대로 한다(`EqualHeightRow`가 필요 없다). `@expo/ui` 확장 뷰(`ExpoUIView` + `UIBaseViewProps`, Expo 문서 "Extending Expo UI")로 만들었다. 짝 버튼(`equalWidths`)은 `HStack` 대신 같은 폭 스택 레이아웃(Apple WWDC22 "Compose custom layouts with SwiftUI"의 같은 폭 스택 + `ViewThatFits` 예제): `HStack`은 이상적 폭의 합으로 "들어간다"고 판단한 뒤 반씩 나눠, 펼친 Duo AX5에서 "KakaoTalk"이 반 폭에서 두 줄로 꺾였다(실측 310 + 162 + 8 ≤ 480). 같은 폭 레이아웃의 이상적 폭은 (가장 넓은 칸 × 개수 + 간격)이다. `FitRow` 아래에서는 퍼센트가 풀리지 않아 짝 버튼(`NativeButton equalHeight`)은 `width: '100%'` 대신 라벨 프레임으로 칸을 채운다.
  - Android: 같은 판단의 Compose `Layout`: `Row` 후보의 `maxIntrinsicWidth` ≤ 받은 폭이면 `Row`, 아니면 `Column`. `weight(1)` 짝 두 개의 최대 고유 폭은 (넓은 쪽 × 2 + 간격)이라 "반 폭에 한 줄로 들어가는가"가 곧 기준이다. `@expo/ui` `FlowRow`는 쓰지 않았다: Compose `FlowLayout.measureAndCache`가 `weight`를 준 항목의 줄바꿈을 **최소** 고유 폭(한글은 한 음절 폭)으로 판단해 큰 글꼴에서도 쌓이지 않고, `weight` 없이는 반반 폭·값 오른쪽 정렬을 만들 수 없다(`itemVerticalAlignment`도 58.0.29에 미노출).
  - 두 후보가 같은 자식을 그리므로 자식에 `RNHostView`(네이티브 `View` 하나)를 두지 않는다. 자식 안에서 퍼센트 크기를 쓰지 않는다. 남는 폭을 채울 자식은 `Column modifiers={FILL_ROW}`, 짝 버튼 칸은 `useEqualHeights().cellModifiers`.
  - 이 밖의 `isLargeText`(하단 `footer` 고정 여부, `formPanes`, `dashboardColumns`, `sheetTopGap`, 로고 표시)는 레이아웃 칸 수·고정 여부 판단이라 그대로 둔다.
- **금액은 숫자 중간이나 통화 기호 앞뒤에서 꺾이지 않는다**: 영어 금액은 웹 탭과 같은 Intl 표기 `₩28,430,000`(이전 `KRW 28,430,000`은 반 폭 타일에서 "KRW"만 한 줄로 꺾였다, Medium Phone 실측). 한국어 `28,430,000원`과 길이가 같다.
- **요약 타일은 반 폭에 9자리 금액이 한 줄로 들어갈 때만 나란히** 둔다(이전 `@expo/ui` 홈의 기록, 백업과 함께 2026-12-06 삭제. RN 홈은 위 `flexWrap`. `figure` 20 굵게 실측: Android "128,430,000원" 129dp, iOS 149pt → 최소 칸 폭 Android 390dp, iOS 432pt, 글꼴 배율만큼 늘림). 칸 폭은 창 폭 − 좌우 safe area(접힌 Duo 오른쪽 84pt)를 칸 수로 나눈 값. 결과: Medium Phone(411dp)·펼친 Fold·펼친 Duo는 나란히, 360dp 폰·iPhone SE·일반 iPhone(≤430pt)·접힌 Duo는 위아래. 10자리(10억 원) 이상은 보장하지 않는다(`docs/pending-decisions.md`).
- 영어 고객센터 버튼은 "KakaoTalk"(접근성 이름은 "Chat with support on KakaoTalk"): "KakaoTalk chat"은 접힌 Duo 반 폭에서 두 줄로 꺾였다.

### 1-4. RN 홈과 탭 통합·접기/펼치기 (2026-12-02)

- 구조: `collapsable={false}` 래퍼(`canvas` 배경, 위 여백 `useScreenTopInset()`, 좌우 safe area) → RN `ScrollView`(`contentInsetAdjustmentBehavior="automatic"`) → 최대 폭 컬럼(상단 이름표 `HomeHeader` + 카드). 래퍼가 위 여백을 가져 스크롤 영역이 상태 표시줄 아래에서 잘린다(처음에는 스크롤 내용에 위 여백을 줬더니 Android edge-to-edge에서 글자가 시계 아래로 지나갔다, Medium Phone 실측). iOS `automatic`은 아래(탭 바·홈 인디케이터)만 더한다.
- 상태 표시줄 보호 막(2026-12-04): 펼친 Fold에서는 래퍼 패딩이 있어도 스크롤된 카드가 투명한 상태 표시줄 영역(시계·아이콘 아래)에 그려졌다(원인 미확정, 기기 재현 전). Android edge-to-edge 가이드의 system bar protection(상태 표시줄 뒤 불투명 막, M3 상단 영역의 불투명 surface)대로 스크롤 뷰 뒤 형제로 위 여백 높이의 `canvas` 색 막(`position: absolute`, `pointerEvents: 'none'`, 접근성 숨김)을 둔다. iOS도 같은 구조다(헤더 없는 화면이라 큰 제목 내비게이션 바 대신 단색 띠, 탭 바·스크롤 연동은 그대로). 헤더 없는 RN 스크롤 화면을 새로 만들면 같은 막을 둔다(`@expo/ui` 화면은 `TabScreen`의 `overflow: 'hidden'` 래퍼가 맡는다).
- 확인(2026-12-02): 홈 탭 다시 누르기 → 맨 위로(Android Medium Phone, 접힌 iPhone Duo, iPhone SE), iOS 내용이 탭 바 아래로 스크롤되고 끝은 탭 바 위에서 멈춤(SE), 펼친 Duo·Fold 2칸, 큰 글꼴 1칸(2026-12-06부터 큰 글꼴도 2칸).
- 접기/펼치기 뒤 스크롤 끝 빈 공간: 사전 점검에서 RN `ScrollView` 안에 `Host matchContents`를 두었을 때 펼친 Duo에서 한 화면 넘게 비었다. `matchContents` Host는 마운트 때 정한 측정 방식으로 높이를 RN에 알려, 좁은 폭(접힘)에서 잰 높이가 넓은 폭에서 바로 줄지 않는 것으로 본다(원인 추정, 소스 확인 안 함). RN 홈은 `matchContents` Host를 두지 않는다(아이콘만 아이콘 크기 고정 `Host`). 펼친 Duo에서 접기→펼치기 2회, Fold에서 `wm size` 접힘 폭↔원래 폭 1회 뒤 스크롤 끝에 빈 공간이 없었다(첫 회차 Duo에서 약 56pt 더 스크롤되었고 두 번째에는 없었다: 접힌 상태의 아래 인셋이 잠시 남은 것으로 보임).
- Yoga 함정: 줄바꿈(`flexWrap`) 행에서 `flexGrow`와 `flexShrink`를 둘 다 가진 자식이 하나뿐이면 Yoga가 그 자식의 flex-basis를 0으로 둔다(`computeFlexBasisForChildren` single flex child 최적화). 그러면 줄바꿈이 일어나지 않고 그 글이 한 글자 폭까지 줄었다(Duo AX5에서 "Approved 38 · Cancelled 2"가 세로로 한 글자씩). 줄바꿈 행의 글은 `flexGrow: 1`만 준다(기본 `flexShrink: 0`, flex-basis는 부모 폭 이하의 내용 폭).
- 나란한 칸 폭: 칸마다 내용 폭(flex-basis auto) + 남는 폭을 똑같이 더하므로 두 칸 폭이 글 길이만큼 조금 다르다(`자주 쓰는 기능` 칸, 요약 타일, 고객센터 버튼). 같은 폭으로 만들려면 flex-basis를 같게(예: 0) 둬야 하는데 그러면 줄바꿈이 일어나지 않는다.
- iOS 큰 글꼴: RN `Text`는 모든 크기에 같은 배율(`fontScale`, AX5 약 3.1)을 곱한다. SwiftUI 텍스트 스타일은 큰 글자일수록 덜 커지므로(largeTitle 34 → AX5 약 60) RN 홈의 대표 금액은 이전보다 훨씬 크고 AX5에서 숫자 중간에서 줄바꿈된다(사용자 결정대로 `dynamicTypeRamp`·`maxFontSizeMultiplier` 없이 기본값).
- 미해결 관찰(홈 변경과 무관할 수 있음): 펼친 Duo에서 접기·펼치기를 반복한 뒤 iOS 세로 탭 바가 창 왼쪽에 나타나 홈 카드 왼쪽 위를 덮었다. 좌우 여백은 `useSafeAreaInsets()`(창 기준)라 탭 바 위치를 모른다.

## 2. 시스템 글꼴 크기

| 항목 | 방식 | 근거 |
| --- | --- | --- |
| RN 화면(홈) 문구 | React Native `Text`를 감싼 `AppText`(`shared/ui/app-text`, variant는 `NativeText`와 같은 `TEXT_SIZES`). 기본이 시스템 글꼴 크기 추종(`allowFontScaling` 기본 true), 줄바꿈 기본 | RN 기본 |
| `@expo/ui` 안의 문구 | `NativeText` (플랫폼 파일 분리) | 아래 |
| 입력창/버튼 | `fontSize`를 **지정하지 않는다**. 네이티브 기본 글꼴이 크기를 따른다 | |

**`@expo/ui` `Text`의 함정 (소스 확인):**
- iOS: universal `Text`에 `textStyle.fontSize`를 주면 SwiftUI `font({ size })`가 되고, 이는 **고정 크기라 Dynamic Type으로 커지지 않는다** (modifier 주석: "Fixed-size system font (no Dynamic Type scaling)"). 커지게 하려면 `font({ textStyle: 'title2' })` 같은 SwiftUI text style을 쓴다.
- Android: `fontSize`는 Compose `sp`로 변환되어(`TextView.kt`) 시스템 글꼴 크기를 따른다.
- 그래서 `native-text.ios.tsx`는 text style 모디파이어(+ `isHeader` 접근성 trait), Android는 플랫폼 중립 `native-text.tsx`(universal `Text`, `fontSize`는 sp)를 쓴다.
- Android 한글 줄바꿈 (2026-12-07 사용자 결정): 특별한 줄바꿈 규칙을 두지 않고 플랫폼 기본(Compose `LineBreak.Simple`)을 쓴다. 한글이 음절 중간에서 끊길 수 있다("결/제", 토스와 같음). 이전에 쓰던 `lineBreak: 'heading'`(어절 단위 `WordBreak.Phrase`)은 줄 길이를 고르게 맞춰(Balanced) 두 줄 설명이 폭의 절반에서 끊겨(설정 알림 설명, 생체 인증 안내, Pixel 실측) 모든 Compose `Text`에서 뺐다. 그래서 Android `NativeText`는 플랫폼 중립 `native-text.tsx`(universal `Text`)를 쓴다. 앱 언어는 계속 Android 앱별 언어(per-app language)로 맞춘다: 로컬 모듈 `modules/app-locale`을 `shared/i18n/native-locale.ts`가 시작 시와 `setLanguage()`마다 부른다(Compose 날짜 선택기 등이 앱 언어를 따르게, 부수 효과로 OS 설정의 앱 언어와 Gboard 기본 입력 언어도 따른다).

**RN `Text` 한글 줄바꿈 (2026-12-02 사용자 수용, 12-07 iOS 변경):** RN 화면(홈, 필수 공지 대화상자)의 `AppText`는 iOS에서만 `lineBreakStrategyIOS="hangul-word"`로 어절 단위로 끊는다(기본 `none`은 "변경/된"처럼 끊었다, iPhone SE 실측). 그 밖의 줄바꿈 옵션(`textBreakStrategy`, `dynamicTypeRamp`, `maxFontSizeMultiplier` 등)은 주지 않는다. Android RN `Text`에는 같은 설정이 없어 한글을 음절 중간에서 끊을 수 있다("결/제", 필수 공지 본문 포함). 토스와 같은 동작이라 사용자가 받아들였다. `@expo/ui` 화면의 Android `NativeText`도 플랫폼 기본 줄바꿈이다(위).

**큰 글꼴에서 단어·숫자 중간 줄바꿈은 결함이 아니다 (2026-12-12 사용자 결정, 앱·웹 같은 기준):** 영어·한글 단어("payme/nts", "가맹/점")와 금액("₩1,2/50,000")이 중간에서 끊겨도 된다(토스와 같음). 이를 막으려고 배치를 바꾸거나(`isLargeText` 쌓기), 줄바꿈 규칙(`keep-all` 등)이나 글자 줄이기(`adjustsFontSizeToFit`)를 쓰지 않는다. 결함은 가로로 넘치거나 잘려 안 보이는 것뿐이다. (같은 날 넣었던 홈 목록 행 쌓기는 되돌림.)

**금지:** `allowFontScaling={false}`, 본문에 `maxFontSizeMultiplier` 상한, RN 텍스트 `lineHeight` 고정값(큰 글꼴에서 글자가 잘림. 문구는 `NativeText` variant로만 크기를 정한다), `numberOfLines`로 의미 있는 문구 자르기(아래 "긴 이름"만 예외).

**긴 이름(2026-12-23 사용자 요청으로 조사):** 가맹점명·구매자명·상품명·공지 제목처럼 길이를 앱이 정하지 못하는 값의 기준이다. 웹도 같다.

| 곳 | 방식 |
|---|---|
| 누르면 전체 이름이 있는 화면으로 가는 목록 행, 홈 상단 상호, 홈 최근 공지 | 두 줄까지, 넘치면 `…`(앱 `NAME_LINES`, 웹 `line-clamp-2`) |
| 고르는 목록, 고른 값 표시, 상세, 영수증, 확인 창, 설정 계정 카드 | 끝까지 줄바꿈(앞부분이 같은 지점을 구분해야 한다) |
| 금액, 날짜, 상태, 버튼, 안내 문구 | 자르지 않는다 |

- 스크린 리더는 늘 전체 이름을 읽는다. 글꼴 배율로 줄 수를 바꾸지 않는다.
- 근거: 토스 거래 목록은 상호를 두 줄까지 줄바꿈, 당근은 한 줄 말줄임(`docs/ui-references`). Apple HIG Typography는 전체를 볼 다른 화면이 없으면 스크롤 영역에서 자르지 말라고 한다. Carbon은 긴 항목 이름은 줄여도 되지만 제목·라벨·오류는 자르지 말라고 한다.

미확인: iOS 접근성 최대 크기(accessibility5)와 Android 200%에서 실제 줄바꿈/스크롤 동작.

### 2-1. Android: 글꼴 크기 변경은 OS 기본 동작 (2026-12-02 갱신)

**2026-12-13 재확인(사용자):** 글꼴 크기를 바꾸면 Android가 Activity를 다시 만들고 앱이 처음 화면부터 다시 그려지는 것을 받아들인다. `configChanges` 플러그인·코드를 추가하지 않는다. 개발 빌드에서는 이때 `Your app mounted a second time while the first instance was still handling deep links…` 경고가 뜬다(expo-router 58.1.0).

**현재(2026-12-02 사용자 결정):** 글꼴 크기·굵은 텍스트 변경은 두 플랫폼 모두 OS 기본 동작으로 둔다. `plugins/withAndroidConfigChanges.js`(`fontScale|fontWeightAdjustment` 추가)를 삭제했다. Android는 글꼴을 바꾸면 토스처럼 MainActivity가 재생성된다: 같은 JS 런타임에 루트가 다시 마운트되어 탭이 홈으로 돌아가고 WebView 탭은 다시 로드된다. 토큰은 JS 런타임 메모리에 있어 로그인은 유지된다. 개발 빌드에서는 아래 "configured linking in multiple places" 경고가 다시 뜰 수 있다(개발 전용 검사). 이를 맞추는 계산·패치는 하지 않는다. 남은 `configChanges`: 템플릿 기본 `keyboard|keyboardHidden`(하드웨어 키보드 연결), `orientation|screenSize|smallestScreenSize|screenLayout`(회전·창 크기·폴더블 접기/펼치기, RN이 창 크기로 다시 그림), `uiMode`(다크 모드, `Appearance`), `assetsPaths`(템플릿 기본, 런타임 리소스 경로 변경), `expo-localization` 플러그인의 `locale|layoutDirection`(앱별 언어 변경). 아래는 2026-11-29 기록(이전 결정)이다.


**문제:** 로그인 후 거래 탭에서 시스템 글꼴 크기나 굵은 텍스트를 바꾸면 MainActivity가 재생성되었다(`Config changes=40000000` = `fontScale`, `10000000` = `fontWeightAdjustment`, `wm_relaunch_resume_activity`). 같은 JS 런타임에 루트(`ExpoRoot`)가 새로 마운트되어 현재 탭이 홈으로 돌아가고 WebView 탭이 다시 로드되었다. 로그인은 유지되었다(메모리 토큰은 JS 런타임에 있음).

**"configured linking in multiple places" 오류의 원인:** 앱의 `NavigationContainer`는 expo-router `ExpoRoot` 하나뿐이고(`src/`에 다른 컨테이너·`useLinking`·`Linking` url 구독 없음, `+native-intent`는 경로 변환만), 같은 링킹 설정을 두 번 쓰는 곳도 없다. Activity가 재생성되면 RN이 이전 surface를 비동기로 멈추는 사이 새 surface의 `ExpoRoot`가 먼저 마운트된다. 그래서 expo-router 모듈 전역 `linkingHandlers`(`fork/useLinking`)와 imperative routing queue(`global-state/routingQueueContext`, "multiple navigation containers consuming the shared imperative routing queue")에 이전 루트가 아직 남아 있어 오류가 난다. 두 검사는 모두 개발 빌드 전용이다(`NODE_ENV === 'production'`이면 건너뜀, `__DEV__`). 운영 빌드에서는 뜨지 않으며 실제 딥링크 충돌도 없다. 사용자에게 보이는 실제 문제는 재생성으로 탭과 WebView 상태를 잃는 것이다.

**"사용 중 가끔"의 재현 조건 (Fold 에뮬레이터, 개발 빌드):** 오류는 Activity 재생성 때만 났다. 재생성을 일으키는 것은 `configChanges`에 없는 설정 변경이다: 글꼴 크기, 굵은 텍스트, 디스플레이 크기(`density`). 다크 모드, 창 크기 변경(`wm size`로 폴더블 대용), 백그라운드 복귀, 개발 메뉴 Reload(새 JS 런타임)에서는 나지 않았다. 에뮬레이터는 `adb emu fold`를 지원하지 않아(`Device is not foldable`) 실제 접기·펼치기는 미확인이다. 실제 Fold에서 커버·메인 화면의 밀도가 다르면 접기·펼치기에 `density` 변경이 섞여 재생성될 수 있다. iPhone Duo(iOS)에는 설정 변경 재생성이 없다. 다만 `ExpoAppSceneDelegate`는 scene이 끊겼다 다시 연결되면 같은 프로세스에서 `startReactNative`를 다시 부르므로 같은 경고가 날 수 있다(시뮬레이터에서 재현 방법 없음, 미확인).

**결정(2026-11-29, 2026-12-02 폐기):**
- config plugin `plugins/withAndroidConfigChanges.js`(삭제됨)가 MainActivity `android:configChanges`에 `fontScale|fontWeightAdjustment`를 더한다(`app.json`에 해당 필드가 없음, `ios/`·`android/`는 CNG). Expo SDK 58 템플릿 기본값은 `keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode|smallestScreenSize` + `assetsPaths|locale|layoutDirection`이라 다크 모드·창 크기·회전은 원래 재생성되지 않는다.
- 네이티브 텍스트는 재생성 없이 반영된다. `ReactHostImpl.onConfigurationChanged`가 `DisplayMetricsHolder`를 갱신하고 surface를 다시 레이아웃한다(`enableFontScaleChangesUpdatingLayout`, 기본 켜짐). 굵은 텍스트는 탭 라벨·RN 텍스트에 바로 적용되었다(Fold 실측).
- JS `useWindowDimensions().fontScale`은 RN `DeviceInfoModule`이 캐시하고 `onHostResume`에서만 다시 읽는다. 그러면 폴더블 분할 화면처럼 앱이 resumed 상태로 남은 채 글꼴을 바꿀 때 `useWindowLayout()`·웹에 보내는 `prefs.fontScale`이 이전 값에 머문다. **알려진 제한:** 앱이 앞에 있는 채로 글꼴을 바꾸면 JS 값과 WebView 글자 크기는 다음 resume 때 반영된다(설정 앱에서 바꾸고 돌아오는 보통 경우는 바로 반영). 구성 변경 때 RN `DeviceInfo` 모듈의 `onHostResume`을 직접 부르는 로컬 모듈로 맞출 수 있었지만 채택하지 않았다: RN 내부 모듈 이름과 메서드에 기대어 RN을 올릴 때 조용히 깨질 수 있고, 맞추는 경우가 분할 화면처럼 드물다.
- `density`(디스플레이 크기)는 넣지 않았다. RN 화면 배율(PixelRatio)이 surface 시작 때 정해져 재생성 쪽이 안전하고, 드문 변경이다. 이때는 탭이 홈으로 돌아가고 개발 빌드에서 위 경고가 뜬다(알려진 동작).

## 3. 키보드: 네이티브 방식을 쓴다 (react-native-keyboard-controller 미사용)

**결정 근거**
- Expo 키보드 가이드는 복잡한 폼에 `react-native-keyboard-controller`(`KeyboardAwareScrollView`)를 권한다 (Expo Go에는 없고 개발 빌드 필요).
- 그러나 `KeyboardAwareScrollView`는 포커스된 입력창을 네이티브에서 찾아 스크롤하는데, **Android 구현(`FocusedInputObserver.kt`)이 `newFocus is EditText`일 때만 동작**한다. `@expo/ui`의 Android 입력창은 Compose라서 `EditText`가 아니다 → 자동 스크롤이 동작하지 않을 가능성이 높다 (소스 확인, 기기 미확인).
- `@expo/ui`는 키보드를 네이티브에서 다룬다:
  - **iOS:** SwiftUI는 기본으로 키보드 세이프에어리어를 적용한다. `Host`의 `ignoreSafeArea="keyboard"`는 끄는 옵션이다 (`SafeAreaRegionOptions.swift`).
  - **Android:** `Host`가 `WindowInsets.ime`를 읽어 뷰포트 크기를 계산하고(`HostView.kt`, `useViewportSizeMeasurement`), `imePadding()` 모디파이어를 제공한다 (`ModifierRegistry.kt`).
  - 호스팅된 입력창은 RN의 포커스 조정(`TextInputState`)에 참여한다 → `Keyboard.dismiss()` 등이 동작 (`build/keyboard/interop.js`).
- 따라서 폼 본문을 **하나의 `Host` 안 네이티브 스크롤**(`NativeFormScroll`)로 만들었다:
  - iOS: SwiftUI `ScrollView` + `scrollDismissesKeyboard('interactively')`.
  - Android: Compose `verticalScroll` + `imePadding()`. Host는 시스템바 아래까지 확장되고 `bottomInset`만큼 콘텐츠 하단 패딩을 준다.
- 스크롤 뷰의 패딩은 안쪽 `FormColumn`에 둔다. 스크롤 뷰에 직접 주면(universal ScrollView는 패딩 → `imePadding()` → 스크롤 순으로 모디파이어를 쌓는다) 패딩이 스크롤 영역 밖에 있어 내용이 잘리고, Android에서 하단 인셋이 `imePadding()`과 겹쳐 계산된다.
- 스크롤이 필요 없을 만큼 짧은 폼에서는 스크롤이 일어나지 않고, 길면(작은 화면·큰 글꼴) 스크롤로 입력창에 도달한다. "스크롤 없이 보이게"를 위해 폼을 짧게 유지(필드 2개 + 버튼)하고 로고를 접는다.

**미확인(기기 테스트 필요)**
- iOS: SwiftUI `ScrollView`가 포커스된 `TextField`를 자동으로 보이게 스크롤하는지(`Form`/`List`와 달리 일반 `ScrollView`는 보장이 약하다는 보고가 있다).
- Android: Compose가 `imePadding()` + 스크롤 안에서 커서를 보이게 하는지, edge-to-edge에서 RN 루트가 인셋을 소비하는지.
- **실패 시 대안(순서):** ① Host `useViewportSizeMeasurement` 시도 ② 입력창에 `onFocus`로 직접 스크롤.

## 4. 로고(SVG)

- 2026-12 리브랜딩: 새 심벌(두 고리가 맞물린 K "flow loop", 윗선 빨강, 아랫선 짙은 색)과 브랜드 가이드의 Option 01(심벌과 워드마크를 나란히, 워드마크의 K 유지)을 따른다. 원본은 래스터 그림뿐이라 모양을 기하 도형(굵기 같은 선, 둥근 모서리, 겹치는 곳의 작은 틈)으로 다시 그렸다. 색은 가이드의 `#E61E38`/`#0F172A` 대신 앱의 기존 색을 쓴다(2026-12-13 사용자 결정): 빨강은 테마 `brand` `#ff003a`, 짙은 선은 워드마크 글자와 같은 `korpay-ink`(라이트 `#2D3640`, 다크 `#F2F6FF`).
- `assets/images/korpay-symbol.svg`(심벌 단독)와 `assets/images/korpay-logo.svg`(viewBox `0 0 232.4 56.83`: 심벌 + 워드마크 `Korpay`, Poppins SemiBold(SIL OFL 1.1)를 윤곽선으로 변환, K 전체 브랜드 빨강)를 `expo-image`로 렌더한다 (`BrandLogo height={…}`). 이미 설치돼 있고 SVG를 네이티브 디코더로 그리며 캐시된다.
- 앱 아이콘(iOS `assets/expo.icon` 레이어, `icon.png`, Android 적응형 전경·배경·단색)과 스플래시(`splash-logo*.png`, 심벌만)는 같은 심벌에서 만든다. 래스터 파일의 짙은 선은 `#2D3640`, 다크 스플래시·다크 아이콘은 흰색 `#FFFFFF`로 바꾸고 빨강은 그대로 둔다.
- SDK 58 `svgVariables`로 심벌 짙은 선과 글자 색만 바꾼다: `--korpay-ink`(다크 모드 대응). 심벌 윗선과 K의 빨강은 고정 색. `var(--x, 기본값)`이라 변수를 안 줘도 기본색으로 그려진다 (Expo 문서).
- 테마 빨강 `brand` `#ff003a`(레거시 `CustomColor.mainColor`)는 흰색과 3.95:1이라 **텍스트/버튼 색으로 쓰지 않는다** (로고 같은 그래픽은 대비 규정에서 제외). 버튼/링크는 `action` 색.
- **iOS 시스템 SVG 디코더 제약**: `A/a`(타원 호) 명령이 일부 깨질 수 있다고 문서가 경고 → 로고는 `M/L/H/V/C/Q`만 쓴다 (둥근 타일도 `rect rx`가 아니라 C 곡선 path). 호 명령을 추가하지 않는다.
- Expo의 `react-native-svg` 문서는 SVG를 컴포넌트로 바꿔 쓰는 방식(SVGR)이다. 정적 로고에는 필요 없어 로고에는 쓰지 않았다. (`react-native-svg`는 `sonner-native`의 peer 의존성으로 설치돼 있다.)
- Android는 `viewBox`를 지우지 않아야 한다 (Expo SVG 문서). 로고를 고치면 `brand-logo.tsx`의 `LOGO_ASPECT_RATIO`(232.4/56.83)도 같이 맞춘다. **XML 주석 안에 `--`(연속 하이픈)를 쓰면 네이티브 SVG 파서가 파일 전체를 거부해 아무것도 안 그려진다** (macOS 미리보기는 통과하므로 앱에서 확인한다).
- 로컬 미리보기: `qlmanage -t -s 900 -o <dir> assets/images/korpay-logo.svg`.

## 4-1. 폼 시트 높이 (위 여백) · 글꼴 최대

**문제(2026-11):** 펼친 iPhone Duo·Galaxy Fold에서 `verify`·`login-help` 시트가 창 맨 위까지 올라왔다(iOS large detent 위 끝 8pt, Android 상태 표시줄 바로 아래). 접힌 Duo도 위 safe area가 0이라 같았다.

**플랫폼 가이드(출처):**
- Apple HIG Sheets: large detent는 "fully expanded sheet" 높이, medium은 그 절반. 시트는 부모 화면으로 돌아가기 전 짧은 작업용이며, 복잡하거나 긴 흐름은 full-screen 모달 등 다른 방식을 고려. iPadOS는 page/form sheet(기본 크기, 흐린 배경 위 가운데). visionOS는 "Avoid displaying a sheet that covers most or all of its window". https://developer.apple.com/design/human-interface-guidelines/sheets
- UIKit `UIModalPresentationStyle.formSheet`/`pageSheet`: regular 폭·높이에서는 가운데 카드이고 "A part of the background content always remains visible", compact 폭·regular 높이에서는 "part of the background content visible near the top of the screen", compact 높이에서는 `fullScreen`과 같다. `prefersEdgeAttachedInCompactHeight` 기본 false(=compact 높이에서 전체 화면). https://developer.apple.com/documentation/uikit/uimodalpresentationstyle/formsheet · https://developer.apple.com/documentation/uikit/uisheetpresentationcontroller/prefersedgeattachedincompactheight
- Material 3 바텀 시트 사양: 위 여백 72dp, 창 폭이 640dp를 넘으면 위·옆 여백 56dp, 최대 폭 640dp. https://m3.material.io/components/bottom-sheets/specs (SPA라 검색 결과 인용으로 확인). MDC Android `BottomSheet.md` 표: Max width 640dp. https://github.com/material-components/material-components-android/blob/master/docs/components/BottomSheet.md · Compose `BottomSheetDefaults.SheetMaxWidth` 640dp.
- Expo Router 모달 문서: `sheetAllowedDetents`(숫자 배열 / `'fitToContents'`, `flex: 1` 불가), Android 최대 3개, `sheetInitialDetentIndex`, Android 전용 실험 `unstable_sheetFooter`. "flex: 1 works correctly on iOS when using custom numeric detents"(SDK 55+). https://docs.expo.dev/router/advanced/modals/
- react-native-screens 4.30.1(설치본): `sheetAllowedDetents` 비율은 최대 detent 높이 기준, `sheetExpandsWhenScrolledToEdge`(iOS, 기본 true), `sheetInitialDetentIndex`, `sheetShouldOverflowTopInset`(Android, 기본 false: 비율은 상태 표시줄 아래 높이 기준). iOS는 `UIModalPresentationFormSheet` 고정이고 `prefersEdgeAttachedInCompactHeight`를 노출하지 않는다. Android는 최대 detent < 1이면 키보드가 열릴 때 시트를 위로 옮긴다(`computeSheetOffsetYWithIMEPresent`). 관련 이슈: setOptions로 detent를 바꿔도 Android는 위치를 다시 잡지 않음 https://github.com/software-mansion/react-native-screens/issues/3919

**결정:**
- 위 여백 = M3 값(창 ≤ 640: 72dp, 넓은 창: 56dp, 창 맨 위 기준)을 두 플랫폼 공통으로 쓴다(`SHEET_TOP_GAP`, `useWindowLayout().sheetTopGap`). iOS 휴대폰처럼 시스템 large detent가 이미 그보다 낮으면 손대지 않는다.
- iOS: detent 비율로 낮춘다(`fullSheetDetent` = (창 높이 − 여백) / (창 높이 − (위 safe area + 10))). 펼친 Duo 0.92, 접힌 Duo 0.9. 1보다 작은 detent는 iOS가 아래 모서리도 둥근 떠 있는 카드로 그려 뒤 화면이 위·아래로 보인다.
- Android: 부분 detent는 쓰지 않는다(`footer`가 화면 밖, 키보드 이중 반영). 네이티브 시트는 `[1]`·투명이고 `SheetSurface` 카드가 위 여백과 640dp 폭을 그린다. 카드 위 여백 탭은 스크림 탭처럼 닫는다.
- 여백 0: `isShort`(낮은 창, iOS의 compact 높이 전체 화면과 같은 판단)와 `isLargeText`(배율 ≥ 1.6: iOS AX1 이상, Android 1.8·2.0).
- 글꼴 최대: `isLargeText`에서 `NativeFormScroll`은 `footer`를 고정하지 않고 스크롤 맨 끝에 둔다. 고정하면 접힌 Duo AX5에서 하단 버튼이 시트의 80%를 차지해 본문이 한 줄만 보였고 버튼 라벨이 "카카오톡…"으로 잘렸다. 나란한 지원 버튼은 반 폭에 라벨이 한 줄로 들어가지 않으면 `FitRow`가 세로로 쌓는다(1-3). Android `NativeButton`은 최소 높이 56(고정 높이에서는 font_scale 2.0의 두 줄 라벨이 잘렸다).
- 낮은 창(iOS): 창 높이 < `PINNED_FOOTER_MIN_HEIGHT`(760pt, 펼친 Duo 669pt·접힌 Duo 678pt·iPhone SE 667pt·가로·분할 화면)에서도 iOS `NativeFormScroll`은 `footer`를 스크롤 맨 끝에 둔다. iOS는 포커스된 입력란을 키보드 위 끝 기준으로만 보이게 스크롤하고 스크롤 뷰와 키보드 사이에 고정된 `footer`는 계산에 넣지 않아, 펼친 Duo(키보드 약 230pt)에서 비밀번호 칸이 [로그인] 버튼 뒤에 절반 가려졌다(아이디 칸 포커스 때는 비밀번호 칸 전체, 2026-11-30 실측). SwiftUI 표준 해법(`safeAreaInset(edge: .bottom)`)은 `@expo/ui` 58.0.29에 없다. 키보드 여부가 아니라 창 높이로 정한다(포커스 중 트리 구조를 바꾸면 키보드가 닫힐 수 있다). Android 폼 시트는 고정을 유지한다. Android 전체 화면 폼(`PlainFormScreen`)은 같은 낮은 창 규칙을 쓴다(1-2, 펼친 Fold 실측).
- 대가: 글꼴 최대에서는 키보드가 열려 있을 때 하단 버튼이 키보드 위에 고정되지 않는다(스크롤로 도달). 인증번호는 마지막 자리에서 자동 제출되어 버튼이 필수가 아니다.

**실측(2026-11-22):** iPhone Duo 시뮬레이터(iOS 27.1) 접힘/펼침 × 기본·XXXL·AX5, Galaxy Fold8 에뮬레이터(API 36) 펼침 816×616dp × 1.0·2.0, 같은 에뮬레이터를 `wm size 1080x2520`(360×840dp, 휴대폰 크기 대용) × 1.0·2.0. 에뮬레이터는 접기 상태를 지원하지 않아 실제 Fold 커버 화면은 미확인.

## 5. 기기 테스트 체크리스트

| 시나리오 | 확인 |
| --- | --- |
| iPhone SE/mini 세로 | 폼 전체 도달, 로고/제목 겹침 없음 |
| 글꼴 최대(iOS accessibility5 / Android 200%) | 모든 문구 줄바꿈, 버튼·입력창 잘림 없음, 스크롤로 도달. 시트는 위 여백 없음, 하단 버튼이 스크롤 끝 |
| 폼 시트(펼친/접힌 폴더블, 휴대폰) | 시트 위 끝이 창 맨 위에 붙지 않음(72/56dp), 하단 버튼이 키보드 위에 보임 |
| 키보드 열림 (아이디/비밀번호/인증번호) | 입력 중인 필드와 로그인 버튼 도달 가능 |
| 가로 폰 | 두 단 레이아웃, 로고 축소, 폼 스크롤 |
| 폴드 접힘/펼침 전환(회전 포함) | 레이아웃 재구성, 입력 중이던 텍스트 유지 |
| 다크 모드 | 필드/글자/로고 대비 |
| 분할 화면/리사이즈 | 좁은 창에서도 깨지지 않음 |

## 6. 참고

- https://docs.expo.dev/guides/keyboard-handling/
- https://docs.expo.dev/versions/v58.0.0/sdk/image/ (SVG, `svgVariables`)
- https://docs.expo.dev/versions/v58.0.0/sdk/svg/
- 설치본 소스: `node_modules/@expo/ui/**`, `node_modules/react-native-keyboard-controller/android/**` (제거 전 확인)
