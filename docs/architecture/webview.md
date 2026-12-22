# WebView 설계 (거래 · 정산 · 전체메뉴 탭)

## 방침 (사용자 결정, 2026-11-29)

- 하단 탭은 **홈(네이티브) · 거래 · 정산 · 전체메뉴**. 거래·정산·전체메뉴는 탭마다 `react-native-webview` 하나가 별도 React SPA(`korpay-merchant-web`, 이 저장소 밖)의 탭 루트(`/transactions`, `/settlement`, `/menu`)를 연다(A안: 목록·상세는 웹 라우트, 화면 이동은 웹 안에서).
- 이유: 데이터 화면을 앱 배포 없이 웹 배포만으로 고치기 위해.
- 로그인·OTP·생체인증·설정(비밀번호 변경·푸시·언어)은 네이티브. 로그인을 WebView 안에서 하지 않는다.
- 이전 가맹점 탭은 탭 바에서 빠졌다. 가맹점 정보는 웹 전체메뉴 항목이고, 홈 "내 가맹점 >"은 `nav.open`으로 웹 경로를 연다(아래 "홈 카드 → 웹 경로").

## 구성

| 위치 | 역할 |
| --- | --- |
| `shared/config/env.ts` | `EXPO_PUBLIC_WEB_BASE_URL` 검증. 릴리스는 https만(API 주소와 같은 규칙). 개발 Android 에뮬레이터는 `localhost` → `10.0.2.2` |
| `shared/ui/web-screen/external-link.ts` | WebView 밖(전화 앱·카카오톡 채널)으로 열 수 있는 주소 검사(`isExternalLink`) |
| `shared/ui/web-screen/web-origin.ts` | 허용 출처 하나, 정확한 출처 비교(`isWebOrigin`), 웹 문서 검사(`isWebDocument`: 출처 + `/web` 경로), 주소 만들기(`webUrl`) |
| `shared/ui/web-screen/bridge-messages.ts` | 브리지 계약 v1: 웹 → 앱 zod 스키마(`parseWebMessage`), 앱 → 웹 메시지 타입(`serializeAppMessage`) |
| `shared/ui/web-screen/web-screen.tsx` | 유일한 WebView 호스트: 허용 문서, 로딩/오류/재시도, 메시지 출처·경로 검사, `post`(현재 문서가 웹 문서일 때만 보냄) |
| `features/web-tabs/hooks/use-web-tab.ts` | 앱 쪽 계약 처리: 토큰, 로그아웃, 표시 설정, 뒤로가기, 탭 재선택, 차단 화면, 설정 열기, 웹 경로 열기(`nav.open`), 가맹점 범위 공유 |
| `features/web-tabs/model/web-paths.ts` | 탭 루트(`WEB_TAB_ROOTS`), 앱이 여는 웹 경로(`WEB_PATHS`, 한 곳), 경로 검사(`webTabOf`) |
| `features/web-tabs/model/open-web-tab.ts` | `openWebTab(path)`: 탭 전환 + 탭별 걸린 경로(전달은 `use-web-tab`) |
| `features/web-tabs/model/scope-store.ts` | 가맹점 범위(메모리 전용, 로그아웃 시 삭제) |
| `features/web-tabs/screens/web-tab-screen.tsx` | 탭 화면 3개(`TransactionsTabScreen` 등). 라우트 `src/app/(tabs)/{transactions,settlement,menu}.tsx`가 re-export |

## WebView 설정 (`WebScreen`)

- **이동 제한(2026-12-22)**: `originWhitelist=['*']`로 모든 주소를 `onShouldStartLoadWithRequest`에 보내고 판단은 그 한 곳에서만 한다. 라이브러리는 목록에 없는 주소를 직접 `Linking.openURL`로 밖에 열어(`WebViewShared.tsx` `createOnShouldStartLoadWithRequest`) 앱의 판단을 거치지 않으므로 목록으로 거르지 않는다. 주소마다 결과는 셋 중 하나다: 웹 문서(`isWebDocument`, 아래)는 WebView 안에서 열고, 전화·카카오톡 채널(`isExternalLink`)은 OS로 넘기고, 나머지(다른 사이트, `http:`, `intent:`·커스텀 스킴, `data:`, `file:`, `about:blank`, 같은 출처의 `/api`)는 아무것도 하지 않는다.
- **경로 제한(2026-12-10)**: 같은 출처가 `/api`도 서빙하므로 출처만으로는 부족하다. 이동 허용(`onShouldStartLoadWithRequest`)·메시지 수신(`onMessage`, 보낸 쪽 출처 + 현재 문서)·토큰 전송(`post`)은 모두 `isWebDocument`(`web-origin.ts`) 하나를 쓴다: 출처가 같고(`isWebOrigin`), 표준 `URL`이 정규화한 경로가 정확히 `/web`이거나 `/web/`로 시작해야 한다. 대소문자 구분(`/WEB/` 거부), `/webx`·`//web/…` 거부. 서버·프록시가 `%XX`를 푼 뒤 점 세그먼트를 정리할 수 있으므로(nginx 등) 퍼센트 인코딩을 푼 경로에 `.`·`..` 세그먼트나 `\`가 있거나 풀 수 없으면 거부한다(`/web/..%2Fapi`, `/web%2F..%2Fapi`, `/web/%2e%2e/api`). 공격 입력 표는 `__tests__/bridge.test.ts`.
  - `about:blank`: `isWebDocument`가 아니므로 거부하고 메시지·토큰도 받지 않는다. 웹은 iframe·`about:blank` 문서를 쓰지 않는다.
  - 첫 주소: Android는 첫 로드에 `onShouldStartLoadWithRequest`를 부르지 않는다(react-native-webview Reference.md). 첫 주소는 앱이 `webUrl`로 만든 `/web` 아래 주소이고(검사 표에 포함), 리다이렉트로 다른 경로에 닿아도 메시지·토큰은 `isWebDocument`가 다시 막는다.
- **밖으로 여는 주소(`external-link.ts` `isExternalLink`, 2026-12-22)**: 정해진 모양과 정확히 일치하는 주소만 OS로 넘긴다. 검사 표는 `__tests__/bridge.test.ts`.
  - 카카오톡 채널: `https://pf.kakao.com/_<영문·숫자 1–12자>`와 그 아래 `/chat`·`/friend`만. 쿼리·해시·사용자 정보·포트·퍼센트 인코딩·끝 `/`는 거부. 웹의 상담 주소(`VITE_KAKAO_CHANNEL_URL`)는 빌드 값이라 앱이 정확한 채널 ID를 모르므로 모양으로 검사한다. **웹에 넣는 주소도 이 모양이어야 열린다.**
  - 전화: `tel:` + 숫자 3–15자리(앞 `+` 허용). 구분 기호·내선·다이얼 코드(`*`·`#`·`,`)는 거부. 웹은 숫자만 싣는다. `canOpenURL`을 부르지 않으므로 iOS `LSApplicationQueriesSchemes`는 필요 없다. 주소는 로그에 남기지 않는다.
  - 새 외부 링크가 필요하면 이 함수와 검사 표에 정확한 호스트·경로로 추가한다. `sms:`·`mailto:`는 열지 않는다.
- **새 창(2026-12-10 확인)**: `setSupportMultipleWindows={false}`(Android), `javaScriptCanOpenWindowsAutomatically={false}`, `onOpenWindow` 없음. Android는 새 창 없이 같은 WebView 이동이 되어 `shouldOverrideUrlLoading` → `onShouldStartLoadWithRequest`를 거친다. iOS는 `onOpenWindow`가 없으면 라이브러리(`createWebViewWithConfiguration`)가 같은 WebView에 `loadRequest`해 역시 같은 검사를 거친다. Reference.md는 `setSupportMultipleWindows=false`가 iframe이 최상위로 빠져나가는 위험을 경고하는데, 최상위 이동은 모두 경로 검사를 거치므로 웹 밖으로 나갈 수 없다. `onOpenWindow`로 따로 처리하면 같은 검사를 두 곳에 두게 되므로 쓰지 않는다.
- **파일 접근·혼합 콘텐츠(2026-12-10)**: `allowFileAccess`·`allowFileAccessFromFileURLs`·`allowUniversalAccessFromFileURLs` `false`, `mixedContentMode="never"`. 설치된 14.0.1의 기본값과 같지만(Android `RNCWebViewManagerImpl.createViewInstance`, iOS는 켤 때만 설정) 보안 설정이라 명시한다.
- **캐시·쿠키(2026-12-10)**: `incognito` + `cacheEnabled={false}` + `thirdPartyCookiesEnabled={false}`. 토큰은 쿠키·저장소에 없지만 결제·정산 API 응답이 WebView HTTP 디스크 캐시에 남을 수 있다. iOS `incognito`는 `WKWebsiteDataStore.nonPersistentDataStore`(캐시·쿠키·저장소 모두 메모리), iOS `cacheEnabled={false}`만으로는 효과가 없다(공유 쿠키를 켰을 때만 쓰임). Android `incognito`는 만들 때 `CookieManager.removeAllCookies`·`clearCache(true)`·폼 데이터 삭제 + `LOAD_NO_CACHE`. Android `CookieManager`는 앱 전체 공용(RN `fetch` 포함)이지만 앱 API는 쿠키 없이 Bearer 토큰만 쓴다. 웹은 localStorage·sessionStorage·쿠키·persist 캐시를 쓰지 않으므로(웹 e330629 확인) 잃는 것은 WebView마다 정적 파일을 다시 받는 것뿐이다. 근본 대책은 서버가 `/api` 응답에 `Cache-Control: no-store`를 주는 것(서버 세션 확인 필요).
- **평문 HTTP(2026-12-10 확인)**: 릴리스 `EXPO_PUBLIC_WEB_BASE_URL`·`EXPO_PUBLIC_API_BASE_URL`은 https만(`env.ts`, 아니면 시작 시 검증 오류). Android: main 매니페스트에 `usesCleartextTraffic`이 없고 targetSdk 36이라 기본 평문 차단, 평문 허용은 prebuild 템플릿의 `debug`·`debugOptimized` 매니페스트에만 있다. iOS: `NSAllowsArbitraryLoads=false`, 로컬 개발용 `NSAllowsLocalNetworking`은 `plugins/withReleaseAts`가 Debug가 아닌 빌드에서 지운다. 추가 설정 없음.
- `allowsBackForwardNavigationGestures`(iOS 전용, 웹 히스토리 스와이프. 아래 "뒤로가기"), `allowsLinkPreview={false}`, `webviewDebuggingEnabled={__DEV__}`(원격 디버깅은 개발 빌드만). 이전의 `incognito` 아님 판단(토큰이 저장소에 없으니 이점 없음)은 2026-12-10 철회: API 응답 디스크 캐시 때문에 켠다(위 "캐시·쿠키").
- **배경**: 컨테이너·WebView 모두 `canvas`(라이트 #F2F4F8, 다크 #0B0F19, 웹 `--background`와 같은 값). 웹도 `<meta name="color-scheme">`·CSS로 JS 전에 같은 색을 그린다. 흰 화면 깜빡임 없음.
- **첫 주소**: `/<tab>?theme=light|dark&lang=ko|en`. 웹이 렌더 전에 읽고 주소에서 지운다. 마운트(와 재시도) 때 한 번만 정한다: 값이 바뀔 때마다 `source`를 바꾸면 문서를 다시 불러오므로, 이후 변경은 `prefs`로 보낸다. **토큰·개인정보는 주소에 넣지 않는다.**
- **인셋**: 위쪽(상태 표시줄, iOS 창 모드 컨트롤)은 `useScreenTopInset()`, 좌우는 safe area를 컨테이너 패딩으로 처리한다(웹의 `env(safe-area-inset-*)`는 0이 된다). 아래쪽은 플랫폼 표준을 따른다(2026-12-04):
  - **iOS**: `NativeTabs`(Liquid Glass) 아래 화면은 탭 바 뒤까지 깔리고, 내용이 바 뒤로 흐르는 것이 iOS 26 기본 디자인이다. WebView에 `contentInsetAdjustmentBehavior="automatic"`을 주어 WKWebView 스크롤 뷰가 하단 safe area(탭 바 높이 + 홈 인디케이터, UIKit이 탭 화면 safe area에 넣는 값)만큼 스스로 인셋한다. 마지막 줄은 바 위에서 끝나고, 높이 숫자는 앱에 없다. react-native-webview 기본값이 `never`이고, `NativeTabs`의 자동 인셋(`disableAutomaticContentInsets`의 반대)은 탭 화면의 첫 스크롤 뷰를 마운트 시점에만 바꾸므로 지연 마운트된 WKWebView에는 닿지 않는다. 그래서 WebView prop으로 직접 켠다. 웹 쪽 하단 패딩이나 브리지 값은 필요 없다.
  - **펼친 Duo 세로 탭 바(오른쪽)**: 탭 화면마다 `SafeAreaProvider`가 있어 `useSafeAreaInsets().right`에 탭 바 폭이 들어오고, 컨테이너 오른쪽 패딩으로 바 옆에서 끝난다. 하단은 위와 같이 홈 인디케이터만큼 인셋된다.
  - **Android(2026-12-04 수정)**: 컨테이너 아래 패딩 `useTabBarInset()`(`shared/lib/use-tab-bar-inset.android.ts`: M3 내비게이션 바 높이 max(80dp, 라벨 줄 높이 × 글꼴 배율 포함 항목 높이) + 시스템 내비게이션 인셋)로 WebView가 탭 바 위에서 끝난다. 이전 판단("`NativeTabs`가 `SafeAreaView`로 감싸 해결")은 틀렸다: react-native-screens 4.30.1 `TabsContainer`는 콘텐츠를 창 전체 높이로 두고 탭 바를 겹치며, expo-router가 감싸는 `SafeAreaView`(edges bottom, insetType all)는 탭 바 높이(interface inset)를 배치 전 값 0으로 받아 시스템 인셋만 반영한다(software-mansion/react-native-screens#4664, 메인테이너 재현 확인, 열림. 단일 리스너 문제 #5127은 5.0.0-beta.2에만 수정). 펼친 Fold 전체메뉴의 마지막 행("App info", "Sign out")이 탭 바에 가려졌다. 그래서 Android 탭에서는 자동 감싸기를 끄고(`disableAutomaticContentInsets`, `core/navigation/app-tabs`, iOS는 켬) 화면이 여백을 준다. 웹의 `env(safe-area-inset-bottom)`은 0이고 웹 쪽 처리는 필요 없다. 라이브러리가 고쳐지면 훅과 옵션을 지우고 기본 감싸기로 돌아간다.
  - 한계: 스크롤 표시줄 인셋(`automaticallyAdjustsScrollIndicatorInsets`)은 react-native-webview 14.0.1 New Architecture 네이티브 prop에 없어(기본 `false`) 표시줄은 바 뒤까지 내려간다. 내용 가림은 없다.
- **글꼴**: iOS·Android 모두 시스템 글꼴 배율을 `prefs.fontScale`로 보내고 웹이 루트 글꼴 크기로 적용한다(웹이 배율을 알아야 큰 글꼴에서 열 수를 줄인다. 웹 계약 ec5ebbd). 값은 웹 스키마 범위 0.5–3으로 맞춘다(iOS 접근성 최대 글꼴은 3을 넘고, 범위 밖이면 웹이 값을 버린다). Android WebView `textZoom`은 **100 고정**: 기본값은 시스템 배율을 따라 `prefs.fontScale`과 함께 두 번 커진다. iOS WKWebView는 Dynamic Type을 따르지 않는다.
- **로딩**: 웹이 첫 `nav.state`(라우터가 화면을 그림)를 보낼 때까지 네이티브 스피너(iOS `ProgressView`, Android M3 `CircularProgressIndicator`, `shared/ui/spinner`)가 웹 위를 덮는다. 웹 화면 모양의 스켈레톤은 웹 배포와 어긋나므로 두지 않는다(목록 스켈레톤은 웹이 그린다).
- **오류**: 연결 실패 `onError`, 문서 HTTP 오류 `onHttpError`(≥ 400), 문서는 왔지만 15초 안에 `nav.state`가 없음 → 네이티브 오류("화면을 불러오지 못했어요" + 다시 시도). 다시 시도는 `key`를 바꿔 WebView를 새로 만든다. 웹 프로세스 종료(iOS `onContentProcessDidTerminate`, Android `onRenderProcessGone`)는 빈 화면이 되므로 바로 다시 만든다. 오류 원인은 개발 빌드에서만 코드로 로그(주소·토큰 없음).
- **당겨서 새로고침**: 넣지 않는다. 문서 전체를 다시 불러오면 웹 상태(목록 위치·필터)가 사라지고 토큰 왕복이 다시 일어난다. 목록 새로고침은 웹이 화면 안에서 한다.

## 지연 마운트와 생명주기

- `NativeTabs`는 모든 탭 화면을 처음부터 렌더한다. 탭 화면 훅이 `useFocusEffect`로 **처음 포커스될 때** 첫 경로(`initialPath`: 걸린 `openWebTab` 경로, 없으면 탭 루트)를 정하고, 그 전에는 `canvas` 배경만 그린다. 한 번 만든 WebView는 탭을 오가도 유지한다(웹 히스토리·스크롤 유지). 로그인 직후 홈만 보면 WebView는 하나도 만들어지지 않는다.
- WebView는 `(tabs)` 그룹 안에 있고 `(tabs)`는 `Stack.Protected guard={isSignedIn}` 안에 있다. **어떤 경로로 로그아웃하든**(확인한 로그아웃, 401, 차단 화면, 잠김) `setAccessToken(null)` 순간 열린 WebView에 `auth.cleared`가 가고, 이어서 그룹이 빠지며 WebView와 JS 힙(웹 메모리 토큰 포함)이 함께 사라진다.

## 브리지 계약 v1

형태 `{ type, version: 1, id?, payload }` JSON 문자열. 웹 쪽 정의는 `korpay-merchant-web/src/shared/bridge/messages.ts`, 앱 쪽은 `shared/ui/web-screen/bridge-messages.ts`. 한쪽을 바꾸면 다른 쪽과 이 표를 함께 고친다(웹 프로젝트는 web 세션 소유, 계약 변경은 main을 거친다).

### 받기 전 검사 (웹 → 앱)

1. `onMessage` 이벤트의 `url`이 웹 출처(`isWebOrigin`)가 아니거나, 지금 열린 문서가 웹 문서(`isWebDocument`: 웹 출처 + `/web` 경로)가 아니면 버린다. 이벤트 `url`은 iOS는 보낸 프레임의 전체 주소지만 Android(react-native-webview 14, `WebMessageListener`)는 보낸 쪽 출처뿐(경로 없음)이라, 경로는 현재 문서 주소로 확인한다.
2. JSON 파싱 + zod 스키마. 모르는 `type`·형식이 틀린 메시지는 버린다(내용은 로그에 남기지 않는다).
3. 웹이 보내는 사용자 타입·권한 값은 받지도 신뢰하지도 않는다. 데이터 범위는 서버가 토큰으로 정한다.
4. `nav.state.path`(MID·거래 id 등이 들어갈 수 있다)는 탭별 메모리에만 두고, 오류 리포팅·분석 SDK breadcrumb·로그에 넣지 않는다(앱·웹 공통, 2026-12-03 web 세션 요청). 앱은 지금 `use-web-tab.ts`의 ref에만 보관한다.

| type | payload | 앱 동작 |
| --- | --- | --- |
| `bridge.ready` | `{ webVersion }` | 새 문서 시작. `auth.token`(reason `initial`) → `prefs` → `scope`(고른 값이 있을 때만) → 걸린 `nav.open` 순서로 한 번씩 보낸다 |
| `auth.request` | `{}` | 이번 문서에 토큰을 아직 안 보냈으면 `auth.token` |
| `auth.unauthorized` | `{ code, gen }` | `gen`이 현재 토큰 세대와 같을 때만 앱 401과 같은 경로(`notifyUnauthorized(code)` → 로그아웃 + 로그인 화면 안내). 이전 세대(교체 전 토큰)는 무시 |
| `auth.signOutRequest` | `{}` | 기존 로그아웃 확인 대화상자(`useConfirmSignOut`) → 확인 시 `signOut()`(서버 로그아웃 최대 3초) → 로그아웃 → `auth.cleared` + WebView 제거 |
| `session.activity` | `{ at }` | 마지막 세션 활동 시각 갱신(`shared/api/session-activity.ts`, 미래 시각은 지금으로 자름) |
| `nav.state` | `{ path, canGoBack }` (+`id`) | 탭별로 보관(뒤로가기 판단). 첫 수신이 로딩 완료 신호. `nav.back`의 같은 `id`로 `canGoBack: false`면 네이티브 뒤로가기 실행 |
| `api.blocking` | `{ code: MAINTENANCE \| UPDATE_REQUIRED, data? }` | `ApiError(503/403, code, data)`를 만들어 기존 차단 흐름(`navigateToBlockingScreen` → `routeBlockingError`: 로그인 중이면 스택을 차단 화면 하나로 바꾼 뒤 로컬 로그아웃) |
| `nav.openNative` | `{ screen: 'settings' }` | 허용 목록(`NATIVE_SCREENS`)의 네이티브 화면을 연다(`navigateOnce(router.push('/settings'))`). 모르는 값은 스키마가 버린다 (2026-11-29 추가, 하위 호환. 2026-12-03에 잠깐 넣었던 `biometric`은 같은 날 철회: 생체 인증 진입점은 네이티브 설정 > 보안 하나) |
| `scope.select` | `{ path }` | 가맹점 범위를 골랐다. `path`는 `"all"` 또는 `"<단계>:<불투명 ID>"`, 영문·숫자·`_`·`-`·`:`만, 128자 이하(`scopePathSchema`, 아니면 버림). 앱은 뜻을 해석하지 않고 메모리에 두고 열린 모든 탭(보낸 탭 포함)에 `scope`로 보낸다. 로그아웃 상태면 무시 (2026-11-29 추가) |
| `nav.openTab` | `{ tab: 'transactions' \| 'settlement' \| 'menu', path }` | 다른 웹 탭의 화면을 연다. `tab`은 허용 목록(`BRIDGE_WEB_TABS`), `path`는 512자 이하 문자열(스키마) + 앱의 `nav.open` 경로 검사(`tabPathOf` → `webTabOf`: 같은 출처 상대 경로, 스킴·`//`·`\`·`#`·점 세그먼트 없음, 그 탭 아래)를 통과해야 한다. 앱은 그 탭으로 바꾸고 그 탭 WebView에 `nav.open { path }`를 보낸다(홈 카드와 같은 `openWebTab`: WebView가 없으면 첫 주소, 준비 전이면 `bridge.ready` 뒤, 준비됐으면 바로). 모르는 탭·잘못된 경로는 조용히 버리고 답하지 않는다. 경로는 로그에 남기지 않는다 (2026-12-06 사용자 승인 추가, 하위 호환. 검사 `__tests__/bridge.test.ts`) |
| `error.report` | `{ code, webVersion, apiStatus?, apiCode? }` | 앱 Sentry로 보낸다(`reportWebError`, 개발 빌드는 콘솔 로그도). `code`는 `RENDER_ERROR` \| `UNHANDLED_ERROR` \| `UNHANDLED_REJECTION` \| `CHUNK_LOAD_ERROR` \| `API_ERROR`(모르는 코드는 메시지째 버림), `webVersion`은 `/^[A-Za-z0-9._+-]{1,64}$/`, `apiStatus`(정수 100–599)·`apiCode`(`/^[A-Z_]{1,64}$/`)는 `API_ERROR`에서만(다른 코드에 붙으면 버림). 경로·메시지·스택·쿼리는 보내지 않는다. 같은 오류는 웹이 10초에 한 번으로 거르므로 앱은 거르지 않는다 (2026-12-20 변경, 웹 12a7cdb. 검사 `__tests__/bridge.test.ts`) |

### 보내기 (앱 → 웹)

`WebScreen.post`는 WebView에 열린 문서가 웹 문서(웹 출처 + `/web` 경로, `isWebDocument`)일 때만 보낸다(다른 문서나 같은 출처의 `/api` 응답이 열려 있으면 토큰이 새지 않게). 웹은 iOS `window`, Android `document`의 `message` 이벤트로 받는다.

| type | payload | 언제 |
| --- | --- | --- |
| `auth.token` | `{ token, gen, reason, locale, appVersion, appPlatform }` | `bridge.ready`/`auth.request`(reason `initial`), 토큰이 바뀔 때(`rotated`, 설정 > 비밀번호 변경). `gen`은 토큰이 바뀔 때마다 오르는 값(`session-token.ts` `revision`). `appVersion`/`appPlatform`은 API 헤더(`X-App-Version`/`X-App-Platform`)와 같은 값(`APP_VERSION_INFO`), 못 읽으면 둘 다 `null` |
| `auth.cleared` | `{}` | 어떤 경로로든 로그아웃한 순간(`subscribeAccessToken`) |
| `nav.back` | `{}` + `id` | Android 하드웨어 뒤로가기(아래) |
| `tab.reselect` | `{}` | 이미 보고 있는 탭을 다시 누름 |
| `nav.open` | `{ path }` | 홈 카드가 연 웹 경로(`/transactions/history?period=today` 등, 그 탭 루트 아래). 웹이 준비됐으면 바로, 준비 전이면 `bridge.ready` 처리 끝에. WebView가 아직 없으면 보내지 않고 그 경로를 첫 주소로 연다(아래). 웹이 다시 검증하고, 거부하면 탭 루트에 머문다 (2026-11-29 추가, 웹 구현 전) |
| `scope` | `{ path }` | 가맹점 범위(`scope.select`와 같은 형식). `bridge.ready`마다 `prefs` 다음에(고른 값이 있을 때만), 그리고 어느 탭이든 `scope.select`를 보내면 브리지가 시작된 모든 탭에 (2026-11-29 추가, 웹 구현 전) |
| `prefs` | `{ hideAmounts, fontScale(iOS·Android, 0.5–3), colorScheme: 'light' \| 'dark', locale }` | `bridge.ready`마다 토큰 다음에, 그리고 금액 숨김·테마(OS 다크 모드)·언어(설정)·글꼴 배율이 바뀔 때마다 열린 모든 탭 WebView에. 생체 상태(`biometric`)는 보내지 않는다(2026-12-03 추가 후 같은 날 철회, 웹 전체메뉴에 생체 행 없음) |

토큰은 URL·쿠키·`injectedJavaScript`·전역 변수로 넣지 않고 로그에 남기지 않는다. 웹은 모듈 클로저 변수에만 둔다.

### 홈 카드 → 웹 경로 (`nav.open`)

홈 카드는 `openWebTab(WEB_PATHS.x)`만 부른다(분기는 `use-web-tab` 한 곳). `openWebTab`은 경로가 어느 탭 루트 아래인지 검사하고(`webTabOf`: 스킴·`//`·`\`·`#`·공백·제어 문자·점 세그먼트·512자 초과·탭 밖은 열지 않음), 그 탭에 경로를 걸고(탭마다 마지막 하나) 탭으로 이동한다(`navigateOnce`). 전달은 탭 상태에 따라 하나만 일어난다.

| 탭 WebView 상태 | 전달 |
| --- | --- |
| 아직 없음(첫 포커스 전) | 걸린 경로를 첫 주소로 연다(`webUrl(path, { theme, lang })`). `nav.open`은 보내지 않는다 |
| 있음, 웹 준비 전(`bridge.ready` 전) | 걸어 두고 `bridge.ready` 처리 끝(`auth.token` → `prefs` → `scope` 다음)에 `nav.open` |
| 웹 준비됨 | 바로 `nav.open` |

쿼리(웹 c97d80a): `nav.open`과 첫 주소는 `period`·`status`를 받는다. 순서는 `?period=…&status=…`, `status` 모양은 `^[a-z][A-Za-z]{0,31}$`이고 목록이 모르는 값은 무시한다. 취소 요청 `status`는 `requested` | `processing` | `completed` | `rejected`이며 홈 "처리 중인 취소 요청"은 `/transactions/cancel-requests?status=processing`을 연다. 범위 ID는 URL 금지(아래 "가맹점 범위 공유").

웹에는 문자·카카오톡 결제 요청을 합친 경로가 없다(사용자 결정: 지금은 만들지 않음). 그래서 홈 "자주 쓰는 기능"의 "결제 요청"은 `/transactions`(거래 탭 첫 화면)를 연다.

다시 시도·프로세스 종료로 WebView를 다시 만들면 탭 루트를 연다. 탭이 내려가면(로그아웃) 못 전한 경로를 버린다. 경로(거래·공지 id가 들어간다)는 로그에 남기지 않는다. 웹 라우트가 바뀌면 `WEB_PATHS`만 고친다.

### 가맹점 범위 공유 (`scope.select` / `scope`)

- 웹 탭끼리 같은 범위를 보이게 하려는 것(사용자 결정 2026-11-29: 웹 탭끼리 브리지로 공유, 앱 재실행 시 기억하지 않음).
- 값은 `features/web-tabs/model/scope-store.ts`의 **메모리에만** 둔다. 저장소·URL·로그에 넣지 않는다. 로그아웃(`signOutLocally`의 sign-out 핸들러)과 토큰이 사라진 순간(`auth.cleared`와 같은 시점) 지운다.
- 앱은 값의 뜻(단계·ID)을 해석하지 않는다. 데이터 범위 권한은 서버가 토큰으로 판단한다(웹이 범위 ID로 조회해도 서버가 거부할 수 있어야 한다).
- 웹은 받은 `scope`를 자기 상태로 적용만 하고, 같은 값을 다시 `scope.select`로 되돌려 보내지 않는다(보낸 탭도 `scope`를 받는다).

## 뒤로가기 · 탭 재선택

- **Android 하드웨어 뒤로가기**: 탭이 포커스된 동안 `BackHandler`를 듣는다. 웹이 준비됐으면(`nav.state`를 받음) `nav.back { id }`를 보내고 이벤트를 소비한다. 웹은 열린 시트 → 웹 히스토리 순서로 닫고, 더 갈 곳이 없으면 같은 `id`로 `nav.state { canGoBack: false }`를 답한다. 그때 앱이 네이티브 기본 동작을 대신 한다: 탭 네비게이터 뒤로(`backBehavior` 기본 `firstRoute` = 홈 탭), 갈 곳이 없으면 `BackHandler.exitApp()`. 웹이 준비되기 전(로딩·오류)에는 소비하지 않아 네이티브 기본 동작.
- **iOS 스와이프**: 하드웨어 뒤로가기가 없으므로 WKWebView 내장 가장자리 스와이프(`allowsBackForwardNavigationGestures`)를 켠다. 웹 상세 화면에서 왼쪽 가장자리를 밀면 웹 히스토리로 뒤로 가 탭 루트까지 돌아간다. 탭 루트(히스토리 처음)에서는 아무 일도 없다(탭 네비게이터로 넘어가지 않음). 오른쪽 가장자리 스와이프로 앞으로 가기도 된다. 웹 UI의 뒤로 버튼도 그대로 쓴다.
- **사용자 간 히스토리 분리**: back-forward 목록은 WKWebView 인스턴스에 있다. `(tabs)`는 `Stack.Protected guard={isSignedIn}` 안에 있어(`src/core/navigation/root-stack.tsx`) 로그아웃하면 탭 WebView가 언마운트된다(expo-router는 가드에 걸린 라우트의 화면 대신 `Redirect`를 그린다). 그래서 다음 사용자는 빈 목록으로 시작하고, 앞으로 스와이프로 이전 사용자의 화면에 갈 수 없다. 탭 화면을 로그아웃 뒤에도 살려 두는 구조(WebView 캐시, 가드 밖 이동 등)를 만들면 이 전제가 깨진다.
- **탭 재선택**: expo-router 58 `NativeTabs`는 탭 바를 누를 때마다(같은 탭 포함) 탭 화면에 `tabPress`를 보낸다. 이미 포커스된 탭에서 온 `tabPress`만 `tab.reselect`로 보낸다(다른 탭에서 올 때는 아직 포커스 전). 웹이 루트로 되감거나 맨 위로 스크롤한다. 웹 탭은 네이티브 `disableScrollToTop`·`disablePopToTop`을 켜 WKWebView 스크롤 뷰가 웹과 따로 움직이지 않게 한다(`TAB_ITEMS`의 `web`).

## 설정 진입점

설정(비밀번호 변경·푸시·생체 인증 로그인·언어)은 네이티브 화면(`/settings`)이다. 웹 전체메뉴의 "설정" 항목이 `nav.openNative { screen: 'settings' }`를 보내면 앱이 연다(웹 반영됨, iPhone Duo·Galaxy Fold 확인). 홈 상단 바의 임시 톱니 아이콘은 2026-11-29 제거했다. 생체 인증 로그인은 설정 > 보안 행 → `/settings/biometric`에서만 다룬다(2026-12-03 사용자 결정: 레퍼런스 앱들이 모두 설정 안에만 두고 Android 설정 가이드도 관련 설정을 한 화면에 모으므로, 웹 전체메뉴에 따로 두지 않는다).

## 환경

| 환경 | `EXPO_PUBLIC_WEB_BASE_URL` |
| --- | --- |
| iOS 시뮬레이터 | `http://localhost:5173/web` (`.env.development`) |
| Android 에뮬레이터 | 같은 값, 개발 빌드가 `10.0.2.2`로 바꾼다 |
| 실기기 | `http://<Mac IP>:5173/web` (`.env.development.local`) |
| 릴리스 | `https://<API와 같은 도메인>/web`. https 필수(없거나 http면 시작 시 env 검증 오류) |

웹은 API와 같은 도메인을 경로로 나눠 `/web/` 아래에서 서빙한다(2026-12-10 서버 결정 bca70a5). 값은 출처 + 기준 경로 `/web`이고, 이동·메시지·토큰 검사(`isWebDocument`)는 둘 다 쓴다. 브리지 경로(`nav.open`, `nav.state.path`, `WEB_PATHS`)는 기준 경로 없이 오가고(`/menu/faq`), 첫 주소를 만들 때만 `webUrl`이 붙인다. 웹 라우터는 `basename: '/web'`.

환경 변수를 바꾸면 Metro를 다시 시작해야 한다. `react-native-webview`는 네이티브 모듈이라 처음 추가할 때 `npx expo prebuild` + `run:ios`/`run:android` 재빌드가 필요하다.

## 미정

- 운영 웹 도메인과 서빙 방식(같은 출처 vs 별도 주소 + CORS).
- 포그라운드 복귀 시 마지막 활동 기준 유휴 로그아웃(`auth-jwt.md` "포그라운드 복귀"): 앱·웹 API 성공 시각으로 판단한다(2026-11-29 구현).
