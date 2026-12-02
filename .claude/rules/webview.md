---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# WebView 규칙

설계와 브리지 계약 v1 표: `docs/architecture/webview.md` (웹 쪽 정의: `korpay-merchant-web/src/shared/bridge/messages.ts`, web 세션 소유. 계약 변경은 main을 거친다)

- 거래·정산·전체메뉴 탭은 탭마다 WebView 하나가 별도 React SPA의 탭 루트를 연다. 이 저장소에 웹 코드를 두지 않는다. 로그인/OTP/생체인증/설정/카메라 결제는 **네이티브**.
- WebView는 `shared/ui/web-screen`의 `WebScreen` 하나만 쓴다(허용 출처, 로딩/오류/재시도, 메시지 출처 검사, `post`). 앱 쪽 계약 처리(토큰·로그아웃·prefs(생체 상태 `biometric` 포함)·뒤로가기·재선택·차단·설정/생체 설정 열기·`nav.open`·범위 공유)는 `features/web-tabs/hooks/use-web-tab.ts` 한 곳.
- 허용 출처는 `EXPO_PUBLIC_WEB_BASE_URL`의 출처 하나(`WEB_ORIGIN`). `originWhitelist`에 `*`·`http://*`·`https://*`를 쓰지 않고, `onShouldStartLoadWithRequest`로 출처를 정확히 비교한다. 릴리스는 https만(`env.ts`).
- 웹 → 앱 메시지는 **출처가 보장되지 않는다**: 이벤트 `url`이 웹 출처인지 확인 → `parseWebMessage`(zod) → 모르는 `type`은 버린다. 웹이 보내는 사용자 타입/권한 값을 신뢰하지 않는다.
- 토큰은 브리지 `auth.token`으로만 보낸다. URL·쿼리·쿠키·`injectedJavaScript`·전역 변수·로그에 넣지 않는다. 보내기 전에 WebView의 현재 문서가 웹 출처인지 확인한다(`WebScreen.post`). 첫 주소의 쿼리는 `theme`·`lang`(과 홈 카드가 연 `WEB_PATHS` 경로 자체의 쿼리)뿐이고 마운트 때 한 번만 정한다(바뀔 때마다 다시 불러오지 않는다). 가맹점 범위(`scope`)는 주소에 넣지 않는다.
- `auth.unauthorized`는 `gen`이 현재 토큰 세대(`getTokenRevision()`)일 때만 앱 401 경로(`notifyUnauthorized`). `auth.signOutRequest`는 확인 대화상자(`useConfirmSignOut`)를 거친다. `api.blocking`은 `navigateToBlockingScreen`으로 기존 차단 흐름.
- 오류를 빈 화면으로 두지 않는다: `onError`/`onHttpError`/준비 시간 초과는 네이티브 오류 + 다시 시도(`key` 재마운트), 프로세스 종료는 즉시 재마운트.
- 탭 WebView는 처음 포커스될 때 만들고 유지한다. `(tabs)`가 `Stack.Protected` 안에 있어 로그아웃하면 WebView가 사라진다. 이 구조를 바꾸지 않는다.
- 브리지 메시지를 추가·변경하면 `bridge-messages.ts`, `use-web-tab.ts`, `docs/architecture/webview.md` 표를 함께 고친다.
