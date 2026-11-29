# WebView 설계 (거래 · 정산 · 전체메뉴 탭)

## 방침 (사용자 결정, 2026-11-29)

- 하단 탭은 **홈(네이티브) · 거래 · 정산 · 전체메뉴**. 거래·정산·전체메뉴는 탭마다 `react-native-webview` 하나가 별도 React SPA(`korpay-merchant-web`, 이 저장소 밖)의 탭 루트(`/transactions`, `/settlement`, `/menu`)를 연다(A안: 목록·상세는 웹 라우트, 화면 이동은 웹 안에서).
- 이유: 데이터 화면을 앱 배포 없이 웹 배포만으로 고치기 위해.
- 로그인·OTP·생체인증·설정(비밀번호 변경·푸시·언어)은 네이티브. 로그인을 WebView 안에서 하지 않는다.
- 이전 가맹점 탭은 탭 바에서 빠졌다(가맹점 정보는 웹 전체메뉴로 옮겨 갈 예정, 그 전까지 홈 "내 가맹점 >"은 `/feature/stores` 임시 화면).

## 구성

| 위치 | 역할 |
| --- | --- |
| `shared/config/env.ts` | `EXPO_PUBLIC_WEB_BASE_URL` 검증. 릴리스는 https만(API 주소와 같은 규칙). 개발 Android 에뮬레이터는 `localhost` → `10.0.2.2` |
| `shared/ui/web-screen/web-origin.ts` | 허용 출처 하나(`WEB_ORIGIN`), 정확한 출처 비교(`isWebOrigin`), 주소 만들기(`webUrl`) |
| `shared/ui/web-screen/bridge-messages.ts` | 브리지 계약 v1: 웹 → 앱 zod 스키마(`parseWebMessage`), 앱 → 웹 메시지 타입(`serializeAppMessage`) |
| `shared/ui/web-screen/web-screen.tsx` | 유일한 WebView 호스트: 허용 출처, 로딩/오류/재시도, 메시지 출처 검사, `post`(현재 문서가 웹 출처일 때만 보냄) |
| `features/web-tabs/hooks/use-web-tab.ts` | 앱 쪽 계약 처리: 토큰, 로그아웃, 표시 설정, 뒤로가기, 탭 재선택, 차단 화면, 설정 열기 |
| `features/web-tabs/screens/web-tab-screen.tsx` | 탭 화면 3개(`TransactionsTabScreen` 등). 라우트 `src/app/(tabs)/{transactions,settlement,menu}.tsx`가 re-export |

## WebView 설정 (`WebScreen`)

- **출처 제한**: `originWhitelist=[WEB_ORIGIN]`(기본값 `http://*`·`https://*`를 쓰지 않음). 목록 밖 주소는 WebView가 막고 외부 앱·브라우저로 넘긴다(`Linking`). 그 위에 `onShouldStartLoadWithRequest`가 출처를 정확히 비교한다(사용자 정보가 붙은 주소 등 패턴 우회 방지).
- `setSupportMultipleWindows={false}`, `javaScriptCanOpenWindowsAutomatically={false}`, `allowsBackForwardNavigationGestures={false}`(뒤로가기는 웹 히스토리를 브리지로), `allowsLinkPreview={false}`, `webviewDebuggingEnabled={__DEV__}`, `incognito` 아님(시크릿 모드는 Android에서 쿠키·캐시를 지울 뿐 이점이 없음, 토큰은 저장소에 없음).
- **배경**: 컨테이너·WebView 모두 `canvas`(라이트 #F2F4F8, 다크 #0B0F19, 웹 `--background`와 같은 값). 웹도 `<meta name="color-scheme">`·CSS로 JS 전에 같은 색을 그린다. 흰 화면 깜빡임 없음.
- **첫 주소**: `/<tab>?theme=light|dark&lang=ko|en`. 웹이 렌더 전에 읽고 주소에서 지운다. 마운트(와 재시도) 때 한 번만 정한다: 값이 바뀔 때마다 `source`를 바꾸면 문서를 다시 불러오므로, 이후 변경은 `prefs`로 보낸다. **토큰·개인정보는 주소에 넣지 않는다.**
- **인셋**: 위쪽(상태 표시줄, iOS 창 모드 컨트롤)은 `useScreenTopInset()`, 좌우는 safe area를 컨테이너 패딩으로 처리한다(웹의 `env(safe-area-inset-*)`는 0이 된다). 하단 탭 바는 탭 레이아웃 흐름 안에 있다.
- **글꼴**: Android는 `textZoom = round(fontScale × 100)`. iOS WKWebView는 Dynamic Type을 따르지 않아 `prefs.fontScale`로 보내고 웹이 루트 글꼴 크기로 적용한다(둘을 같이 쓰면 두 번 커진다).
- **로딩**: 웹이 첫 `nav.state`(라우터가 화면을 그림)를 보낼 때까지 네이티브 스피너(iOS `ProgressView`, Android M3 `CircularProgressIndicator`, `shared/ui/spinner`)가 웹 위를 덮는다. 웹 화면 모양의 스켈레톤은 웹 배포와 어긋나므로 두지 않는다(목록 스켈레톤은 웹이 그린다).
- **오류**: 연결 실패 `onError`, 문서 HTTP 오류 `onHttpError`(≥ 400), 문서는 왔지만 15초 안에 `nav.state`가 없음 → 네이티브 오류("화면을 불러오지 못했어요" + 다시 시도). 다시 시도는 `key`를 바꿔 WebView를 새로 만든다. 웹 프로세스 종료(iOS `onContentProcessDidTerminate`, Android `onRenderProcessGone`)는 빈 화면이 되므로 바로 다시 만든다. 오류 원인은 개발 빌드에서만 코드로 로그(주소·토큰 없음).
- **당겨서 새로고침**: 넣지 않는다. 문서 전체를 다시 불러오면 웹 상태(목록 위치·필터)가 사라지고 토큰 왕복이 다시 일어난다. 목록 새로고침은 웹이 화면 안에서 한다.

## 지연 마운트와 생명주기

- `NativeTabs`는 모든 탭 화면을 처음부터 렌더한다. 탭 화면 훅이 `useFocusEffect`로 **처음 포커스될 때** `mounted = true`로 바꾸고, 그 전에는 `canvas` 배경만 그린다. 한 번 만든 WebView는 탭을 오가도 유지한다(웹 히스토리·스크롤 유지). 로그인 직후 홈만 보면 WebView는 하나도 만들어지지 않는다.
- WebView는 `(tabs)` 그룹 안에 있고 `(tabs)`는 `Stack.Protected guard={isSignedIn}` 안에 있다. **어떤 경로로 로그아웃하든**(확인한 로그아웃, 401, 차단 화면, 잠김) `setAccessToken(null)` 순간 열린 WebView에 `auth.cleared`가 가고, 이어서 그룹이 빠지며 WebView와 JS 힙(웹 메모리 토큰 포함)이 함께 사라진다.

## 브리지 계약 v1

형태 `{ type, version: 1, id?, payload }` JSON 문자열. 웹 쪽 정의는 `korpay-merchant-web/src/shared/bridge/messages.ts`, 앱 쪽은 `shared/ui/web-screen/bridge-messages.ts`. 한쪽을 바꾸면 다른 쪽과 이 표를 함께 고친다(웹 프로젝트는 web 세션 소유, 계약 변경은 main을 거친다).

### 받기 전 검사 (웹 → 앱)

1. `onMessage` 이벤트의 `url`이 웹 출처가 아니면 버린다.
2. JSON 파싱 + zod 스키마. 모르는 `type`·형식이 틀린 메시지는 버린다(내용은 로그에 남기지 않는다).
3. 웹이 보내는 사용자 타입·권한 값은 받지도 신뢰하지도 않는다. 데이터 범위는 서버가 토큰으로 정한다.

| type | payload | 앱 동작 |
| --- | --- | --- |
| `bridge.ready` | `{ webVersion }` | 새 문서 시작. `auth.token`(reason `initial`) → `prefs` 순서로 한 번씩 보낸다 |
| `auth.request` | `{}` | 이번 문서에 토큰을 아직 안 보냈으면 `auth.token` |
| `auth.unauthorized` | `{ code, gen }` | `gen`이 현재 토큰 세대와 같을 때만 앱 401과 같은 경로(`notifyUnauthorized(code)` → 로그아웃 + 로그인 화면 안내). 이전 세대(교체 전 토큰)는 무시 |
| `auth.signOutRequest` | `{}` | 기존 로그아웃 확인 대화상자(`useConfirmSignOut`) → 확인 시 `signOut()`(서버 로그아웃 최대 3초) → 로그아웃 → `auth.cleared` + WebView 제거 |
| `session.activity` | `{ at }` | 마지막 세션 활동 시각 갱신(`shared/api/session-activity.ts`, 미래 시각은 지금으로 자름) |
| `nav.state` | `{ path, canGoBack }` (+`id`) | 탭별로 보관(뒤로가기 판단). 첫 수신이 로딩 완료 신호. `nav.back`의 같은 `id`로 `canGoBack: false`면 네이티브 뒤로가기 실행 |
| `api.blocking` | `{ code: MAINTENANCE \| UPDATE_REQUIRED, data? }` | `ApiError(503/403, code, data)`를 만들어 기존 차단 흐름(`navigateToBlockingScreen` → `routeBlockingError`: 로그인 중이면 스택을 차단 화면 하나로 바꾼 뒤 로컬 로그아웃) |
| `nav.openNative` | `{ screen: 'settings' }` | 허용 목록(`NATIVE_SCREENS`)의 네이티브 화면을 연다(`navigateOnce(router.push('/settings'))`). 모르는 값은 스키마가 버린다 (2026-11-29 추가, 하위 호환) |
| `error.report` | `{ code }` | 개발 빌드 로그만(메시지·스택·URL 없음). 운영 오류 리포팅 도구가 생기면 여기서 보낸다 |

### 보내기 (앱 → 웹)

`WebScreen.post`는 WebView에 열린 문서의 출처가 웹 출처일 때만 보낸다(다른 문서가 열려 있으면 토큰이 새지 않게). 웹은 iOS `window`, Android `document`의 `message` 이벤트로 받는다.

| type | payload | 언제 |
| --- | --- | --- |
| `auth.token` | `{ token, gen, reason, locale, appVersion, appPlatform, userType }` | `bridge.ready`/`auth.request`(reason `initial`), 토큰이 바뀔 때(`rotated`, 설정 > 비밀번호 변경). `gen`은 토큰이 바뀔 때마다 오르는 값(`session-token.ts` `revision`). `appVersion`/`appPlatform`은 API 헤더(`X-App-Version`/`X-App-Platform`)와 같은 값(`APP_VERSION_INFO`), 못 읽으면 둘 다 `null`. `userType`은 로그인 계정 유형 숫자(`UserType`: 0·1·2·3·4·5·9, 세션 store), 모르면 `null` (2026-11-29 추가, 하위 호환). 웹의 화면 분기 전용이며 권한 확인은 서버에 남는다(웹·앱 모두 이 값으로 접근을 허용하지 않는다) |
| `auth.cleared` | `{}` | 어떤 경로로든 로그아웃한 순간(`subscribeAccessToken`) |
| `nav.back` | `{}` + `id` | Android 하드웨어 뒤로가기(아래) |
| `tab.reselect` | `{}` | 이미 보고 있는 탭을 다시 누름 |
| `prefs` | `{ hideAmounts, fontScale?(iOS만), colorScheme: 'light' \| 'dark', locale }` | `bridge.ready`마다 토큰 다음에, 그리고 금액 숨김·테마(OS 다크 모드)·언어(설정)·글꼴 배율이 바뀔 때마다 열린 모든 탭 WebView에 |

토큰은 URL·쿠키·`injectedJavaScript`·전역 변수로 넣지 않고 로그에 남기지 않는다. 웹은 모듈 클로저 변수에만 둔다.

## 뒤로가기 · 탭 재선택

- **Android 하드웨어 뒤로가기**: 탭이 포커스된 동안 `BackHandler`를 듣는다. 웹이 준비됐으면(`nav.state`를 받음) `nav.back { id }`를 보내고 이벤트를 소비한다. 웹은 열린 시트 → 웹 히스토리 순서로 닫고, 더 갈 곳이 없으면 같은 `id`로 `nav.state { canGoBack: false }`를 답한다. 그때 앱이 네이티브 기본 동작을 대신 한다: 탭 네비게이터 뒤로(`backBehavior` 기본 `firstRoute` = 홈 탭), 갈 곳이 없으면 `BackHandler.exitApp()`. 웹이 준비되기 전(로딩·오류)에는 소비하지 않아 네이티브 기본 동작.
- iOS는 하드웨어 뒤로가기가 없고 탭 루트에는 뒤로 스와이프가 없다. 웹 상세 화면의 뒤로는 웹 UI가 맡는다(WebView 자체 스와이프 제스처는 끔).
- **탭 재선택**: expo-router 58 `NativeTabs`는 탭 바를 누를 때마다(같은 탭 포함) 탭 화면에 `tabPress`를 보낸다. 이미 포커스된 탭에서 온 `tabPress`만 `tab.reselect`로 보낸다(다른 탭에서 올 때는 아직 포커스 전). 웹이 루트로 되감거나 맨 위로 스크롤한다. 웹 탭은 네이티브 `disableScrollToTop`·`disablePopToTop`을 켜 WKWebView 스크롤 뷰가 웹과 따로 움직이지 않게 한다(`TAB_ITEMS`의 `web`).

## 설정 진입점

설정(비밀번호 변경·푸시·언어)은 네이티브 화면(`/settings`)이다. 웹 전체메뉴의 "설정" 항목이 `nav.openNative { screen: 'settings' }`를 보내면 앱이 연다(웹 반영됨, iPhone Duo·Galaxy Fold 확인). 홈 상단 바의 톱니 아이콘은 그 전에 넣은 임시 진입점이며 유지 여부는 `docs/pending-decisions.md` 2-4.

## 환경

| 환경 | `EXPO_PUBLIC_WEB_BASE_URL` |
| --- | --- |
| iOS 시뮬레이터 | `http://localhost:5173` (`.env.development`) |
| Android 에뮬레이터 | 같은 값, 개발 빌드가 `10.0.2.2`로 바꾼다 |
| 실기기 | `http://<Mac IP>:5173` (`.env.development.local`) |
| 릴리스 | https 필수(없거나 http면 시작 시 env 검증 오류). 운영 서빙 방식은 미정(`pending-decisions.md` 6) |

환경 변수를 바꾸면 Metro를 다시 시작해야 한다. `react-native-webview`는 네이티브 모듈이라 처음 추가할 때 `npx expo prebuild` + `run:ios`/`run:android` 재빌드가 필요하다.

## 미정

- 운영 웹 도메인과 서빙 방식(같은 출처 vs 별도 주소 + CORS).
- 포그라운드 복귀 시 마지막 활동 기준 유휴 로그아웃(`auth-jwt.md` "앱 백그라운드"): 활동 시각은 이제 앱·웹 API 모두 기록하지만 판단 로직은 아직 없다.
- 운영 오류 리포팅 도구(지금은 `error.report`를 개발 로그로만).
