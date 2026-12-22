---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# WebView 규칙

설계와 브리지 계약 v1 표: `docs/architecture/webview.md` (웹 쪽 정의: `korpay-merchant-web/src/shared/bridge/messages.ts`, web 세션 소유. 계약 변경은 main을 거친다)

- 거래·정산·전체메뉴 탭은 탭마다 WebView 하나가 별도 React SPA의 탭 루트를 연다. 이 저장소에 웹 코드를 두지 않는다. 로그인/OTP/생체인증/설정/카메라 결제는 **네이티브**.
- WebView는 `shared/ui/web-screen`의 `WebScreen` 하나만 쓴다(허용 출처, 로딩/오류/재시도, 메시지 출처 검사, `post`). 앱 쪽 계약 처리(토큰·로그아웃·prefs·뒤로가기·재선택·차단·설정 열기·`nav.open`·범위 공유)는 `features/web-tabs/hooks/use-web-tab.ts` 한 곳.
- 허용 출처는 `EXPO_PUBLIC_WEB_BASE_URL`의 출처 하나. 릴리스는 https만(`env.ts`). `originWhitelist`는 `['*']`로 두고 바꾸지 않는다: 목록에 없는 주소는 라이브러리가 앱의 판단 없이 밖으로 연다. 모든 이동은 `onShouldStartLoadWithRequest` 한 곳에서 정한다: `isWebDocument`면 허용, `isExternalLink`(전화번호·카카오톡 채널 모양과 정확히 일치)면 OS로 열고, 나머지는 모두 거부. 다른 https 주소를 브라우저로 여는 경로를 만들지 않는다.
- 같은 출처가 `/api`도 서빙한다: 이동 허용·메시지 수신·토큰 전송은 모두 `isWebDocument`(출처 + 정규화한 경로가 정확히 `/web` 또는 `/web/…`, 인코딩을 풀어 점 세그먼트·`\`가 생기면 거부) 하나로 검사한다. 정규식이나 문자열 접두사로 따로 검사하지 않는다. 공격 입력은 `__tests__/bridge.test.ts` 표에 추가한다.
- 보안 prop을 바꾸지 않는다: `setSupportMultipleWindows={false}`, `javaScriptCanOpenWindowsAutomatically={false}`(`onOpenWindow` 없음), 파일 접근 3종 `false`, `mixedContentMode="never"`, `incognito` + `cacheEnabled={false}`(API 응답 디스크 캐시 방지), `thirdPartyCookiesEnabled={false}`, `webviewDebuggingEnabled={__DEV__}`. 평문 허용은 개발 빌드만(Android debug 매니페스트, iOS `withReleaseAts`).
- 웹 → 앱 메시지는 **출처가 보장되지 않는다**: 이벤트 `url`이 웹 출처(`isWebOrigin`)이고 현재 문서가 웹 문서(`isWebDocument`)인지 확인(Android는 이벤트 `url`이 출처만이라 경로는 현재 문서로 본다) → `parseWebMessage`(zod) → 모르는 `type`은 버린다. 웹이 보내는 사용자 타입/권한 값을 신뢰하지 않는다.
- 토큰은 브리지 `auth.token`으로만 보낸다. URL·쿼리·쿠키·`injectedJavaScript`·전역 변수·로그에 넣지 않는다. 보내기 전에 WebView의 현재 문서가 웹 문서(`isWebDocument`)인지 확인한다(`WebScreen.post`). 앱 → 웹 메시지 타입에 기기 비밀(`deviceSecret`) 등 다른 비밀을 넣지 않는다. 첫 주소의 쿼리는 `theme`·`lang`(과 홈 카드가 연 `WEB_PATHS` 경로 자체의 쿼리)뿐이고 마운트 때 한 번만 정한다(바뀔 때마다 다시 불러오지 않는다). 가맹점 범위(`scope`)는 주소에 넣지 않는다.
- `auth.unauthorized`는 `gen`이 현재 토큰 세대(`getTokenRevision()`)일 때만 앱 401 경로(`notifyUnauthorized`). `auth.signOutRequest`는 확인 대화상자(`useConfirmSignOut`)를 거친다. `api.blocking`은 `navigateToBlockingScreen`으로 기존 차단 흐름.
- 오류를 빈 화면으로 두지 않는다: `onError`/`onHttpError`/준비 시간 초과는 네이티브 오류 + 다시 시도(`key` 재마운트), 프로세스 종료는 즉시 재마운트.
- 탭 WebView는 처음 포커스될 때 만들고 유지한다. `(tabs)`가 `Stack.Protected` 안에 있어 로그아웃하면 WebView가 사라진다. 이 구조를 바꾸지 않는다.
- 브리지 메시지를 추가·변경하면 `bridge-messages.ts`, `use-web-tab.ts`, `docs/architecture/webview.md` 표를 함께 고친다.
