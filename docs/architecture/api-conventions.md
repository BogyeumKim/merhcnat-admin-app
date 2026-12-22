# API 규약: 오류 응답, HTTP 클라이언트

## 1. 로그인 거부(타입 10 등)를 200으로 내려줄까, 오류 status로 내려줄까

**권장: 오류 status + 안정적인 오류 코드.** 200으로 성공처럼 내려주고 본문으로 구분하는 방식은 권하지 않는다.

근거와 한계:
- RFC 9457(Problem Details for HTTP APIs)의 예시는 권한 부족류에 **403**을 쓰고, 본문에 기계가 읽는 타입/확장 필드를 둔다. 클라이언트는 모르는 확장 필드를 무시해야 해서 안정적인 `code` 필드를 추가하기 안전하다.
- 검색에서 "로그인 거부를 200 + 오류 본문으로 내리는 것이 표준"이라는 자료는 찾지 못했다. 반대로 200을 권하는 자료도 없었다. 이 항목은 일반적인 REST 관행과 RFC 예시에 근거한 판단이다.
- 레거시는 200 안에 `res_code`(`0000` 등)를 넣는 방식이었다. 새 서버는 200이 아닌 status를 쓰기로 이미 결정했고, 이는 위 권장과 같다.

권장 형식 (RFC 9457 기반, 필드 예시):

```json
{ "type": "…/login-denied", "title": "Account type not allowed", "status": 403,
  "code": "ACCOUNT_TYPE_NOT_ALLOWED" }
```

- 인증 실패(비밀번호 오류)는 401, 계정은 확인됐지만 접근 불가(타입 10)는 403을 권장. 추가 인증 필요는 `device-binding.md`의 `code`로 구분. 정확한 status는 서버와 합의.

## 2. 서버가 메시지를 동적으로 내려주는 것이 나은가

앱이 **한국어/영어 두 언어**를 지원하므로 서버가 만든 문장을 그대로 보여주면 앱 언어와 어긋날 수 있다.
- **권장:** 서버는 안정적인 `code`만 내려주고, 앱이 `errors.<code>`를 i18n으로 번역해 보여준다. 모르는 코드는 일반 오류 문구로 대체한다.
- RFC 9457 예시도 사람이 읽는 `title/detail`은 부가 정보이고, 클라이언트가 `code`/`type`으로 처리하는 패턴이다 (이 부분은 예시로부터의 추론).
- 점검 화면도 서버 문구 없이 시각(`startedAt`/`endsAt`)만 받는다(2026-11-22 결정). 서버가 정말 동적 문구를 줘야 하는 기능이 생기면 `Accept-Language`(ko/en)를 보고 서버가 번역해서 주는 별도 필드(`displayMessage`)를 두는 방식을 검토한다.

## 3. HTTP 클라이언트: 2026년 기준

조사 결과 (npm 다운로드 수치는 검증하지 못했다):

- **전역 `fetch`가 기본 권장**이라는 2026년 가이드가 여러 곳이다. 재시도/타임아웃이 필요하면 `ky`, 인터셉터나 구형 환경 지원이 필요하면 `axios`가 보조 선택지로 소개된다.
- **Expo SDK 56부터 전역 `fetch`가 `expo/fetch`다.** (Expo SDK 56 changelog, SDK 58 문서에서 확인: iOS/Android에서 `expo/fetch`가 전역 `fetch`. 끄려면 `EXPO_PUBLIC_USE_RN_FETCH=1`.) WinterTC 호환이며 `AbortSignal.timeout`, `AbortSignal.any`를 지원한다.
- axios는 React Native에서 `fetch`가 아니라 `XMLHttpRequest`를 쓴다는 블로그 한 곳의 설명이 있다 (검증 안 됨).
- **OkHttp**는 React Native의 Android 네트워킹이 내부적으로 쓰는 네이티브 라이브러리라는 것이 일반 지식이다 (이 세션에서 확인하지 못함). JS에서 고르는 대상이 아니다.
- axios의 주된 장점은 인터셉터인데, 이 앱에 필요한 것은 몇 가지뿐이다: `Authorization` 헤더 부착, 로그인 응답 토큰 적용, 401 → 로그아웃, 오류 정규화(RFC 9457 → 앱 오류 타입). 재시도/캐시는 TanStack Query가 맡는다.

**결정(사용자): 전역 `fetch`로 진행.** `shared/api/client.ts`에 얇은 래퍼를 둔다. 의존성 추가 없음.

## 4. 참고

- RFC 9457: https://www.rfc-editor.org/rfc/rfc9457.html
- Expo SDK 56 changelog / SDK 58 `expo` 문서의 fetch 항목

## 5. 점검 중(maintenance) 응답

로그인 시 서버가 "점검 중"을 알려야 하는 경우가 있다 (전체 점검 + 특정 사용자 타입만 점검).

**조사 결과** (문서/커뮤니티 수준, 여러 곳에서 같은 패턴)
- 점검은 **`503 Service Unavailable` + `Retry-After` 헤더 + JSON 본문(시작/종료 시각)** 으로 내려 일반 오류와 구분한다 (Infor API Gateway 문서). `Retry-After`는 초 또는 HTTP-date.
- `Retry-After`가 없으면 클라이언트는 일반 500처럼 취급한다 (TBC Bank 문서).
- 점검을 5xx로 보는 것이 맞는지에 대한 논쟁이 있다 (Drupal 이슈: 점검은 서버 오류가 아니라 관리자의 선택). 그래도 `503` + `Retry-After`가 가장 널리 쓰인다.
- **사용자 그룹별 점검 응답을 다룬 자료는 찾지 못했다.** 아래는 이 앱 요구에 맞춘 설계 제안이다.

**설계 제안**
- status `503`, `Retry-After`(있으면), 본문은 RFC 9457 형태 + 구조화 필드:

```json
{ "type": "…/maintenance", "status": 503, "code": "MAINTENANCE",
  "scope": "ALL | USER_TYPE", "startAt": "2026-10-26T01:00:00+09:00", "endAt": "2026-10-26T03:00:00+09:00" }
```
- 앱은 **문장이 아니라 시각을 받아** 앱 언어(ko/en)로 포맷해 점검 화면을 보여준다 (`errors.MAINTENANCE` + 기간). 서버가 준 문장을 그대로 쓰지 않는다.
- **사용자 타입별 점검은 비밀번호 검증 이후에 판단하도록 서버에 요청한다.** 타입을 알려면 계정을 먼저 조회해야 하는데, 비밀번호 확인 전에 "이 ID는 ○○ 타입이라 점검 중"이라고 답하면 ID로 계정 타입을 추측할 수 있다 (일반 보안 판단, 출처 없음). 전체 점검(`scope: ALL`)은 인증 전에도 내려도 된다.
- 점검 응답에서는 자동 재시도하지 않는다. 점검 화면 + 확인 버튼. 로그인 이후 점검이 시작돼 API가 `MAINTENANCE`를 주면 점검 화면으로 보내고 로그아웃할지는 정책 결정.
- CDN/게이트웨이가 JSON이 아닌 503 HTML을 줄 수 있다 → 본문 파싱에 실패한 503은 일반 "서비스 이용 불가" 오류로 처리한다.

## 6. 오류 코드 초안 (서버와 합의 필요, 값/상태는 제안)

확정된 status 체계는 `docs/backend-contract/app-migration-server-login.md`의 "HTTP status 체계"(2026-11-22)를 따른다. 아래는 초기 제안이다.

| code | status | 의미 | 앱 동작 |
| --- | --- | --- | --- |
| `INVALID_CREDENTIALS` | 401 | ID/비밀번호 불일치 | 입력 오류 문구 (계정 존재 여부는 드러내지 않음) |
| `ACCOUNT_TYPE_NOT_ALLOWED` | 403 | 타입 10 등 로그인 불가 계정 | 이용 불가 안내 |
| `MAINTENANCE` | 503 | 전체/타입별 점검 | 점검 화면(기간 표시) |
| `OTP_INVALID` / `OTP_EXPIRED` | 400 | 인증 코드 오류/만료 | 재입력/재전송 |
| `OTP_LOCKED` / `TOO_MANY_REQUESTS` | 429 | 시도/요청 과다 | 잠금 안내(`Retry-After`) |
| `TOKEN_EXPIRED` | 401 | 토큰 절대 수명(12시간) 만료(서명·aud·typ는 유효, `exp`만 지남). 그 외 무효 토큰은 `UNAUTHORIZED`(앱은 `SESSION_EXPIRED`로 취급) | 로그아웃 + 로그인 화면 12시간 안내(`maxLifetime`) |

## 7. `fetch`로 헤더 부착과 응답 헤더 토큰 저장이 되나

된다. 둘 다 Fetch 표준 API다 (`Headers`, `Response.headers.get`). 실제 구현은 `shared/api/client.ts`이고 아래는 처음 설계 스케치다.

```ts
// shared/api/client.ts (설계. 서버 계약 확정 후 구현)
export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = getAccessToken();                       // 메모리 저장소 (React 밖에서도 접근)
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    signal: init.signal ?? AbortSignal.timeout(15_000), // SDK 56+ expo/fetch 지원
  });

  if (!response.ok) throw await toApiError(response);           // 401이면 signOut() + 캐시 비우기
  return response;
}
```

- 헤더 이름은 대소문자를 구분하지 않는다. 같은 이름 헤더가 여러 개면 `get`은 합쳐서 돌려준다.
- 토큰 저장소는 React 밖에서 읽고 써야 하므로 컴포넌트 상태(Context)가 아니라 **비영속 zustand vanilla store**(`shared/api/session-token.ts`)다 (구현됨).
- 일반 응답은 토큰을 싣지 않는다(유휴 연장은 서버 TTL). 새 토큰은 로그인 완료·비밀번호 변경 응답 본문의 `accessToken`으로만 온다(`Access-Token` 헤더는 2026-11-23부터 읽지 않음). 구현은 `shared/api/client.ts`의 `apiTokenJson`(`docs/architecture/auth-jwt.md`).

## 8. 전송 보안: 릴리스는 HTTPS만 (2026-11-29)

- **API 주소:** `shared/config/env.ts`가 릴리스 빌드(`!__DEV__`)에서 `EXPO_PUBLIC_API_BASE_URL`이 `https://`가 아니면 시작 시점에 실패한다(zod 검증 오류). 개발 빌드는 로컬 서버용 `http://`를 허용하고 Android `localhost` → `10.0.2.2` 치환도 그대로다.
- **iOS ATS:** Expo 템플릿 Info.plist에는 `NSAllowsLocalNetworking=true`가 들어 있다(`app.config.ts`이 아니라 prebuild 템플릿에서 옴). Info.plist는 빌드 구성별로 값을 나눌 수 없으므로 config plugin `plugins/withReleaseAts.js`가 Xcode Run Script 단계(`[Security] Strip NSAllowsLocalNetworking (non-Debug)`)를 추가해, **Debug가 아닌 구성**(Release·Archive·`expo run:ios --configuration Release`·EAS)으로 빌드된 앱의 Info.plist에서 키를 지운다. 소스 `ios/.../Info.plist`와 `npx expo config --type introspect` 결과에는 키가 남아 있는 것이 정상이다(빌드 산출물에서만 제거).
  - prebuild 시점 환경 변수(`APP_VARIANT` 등)로 키를 빼는 방식은 쓰지 않았다: 로컬 개발이 `npx expo prebuild` 한 번으로 만든 `ios/`를 그대로 Release/Archive에도 쓰면 변수 설정을 잊었을 때 키가 남는다. Xcode 구성에 묶으면 생성된 프로젝트가 같아도 Debug만 키를 가진다. 대가는 빌드 단계 하나(입력 경로를 처리된 Info.plist로 둬 생성 뒤에 실행, 출력 경로는 "Multiple commands produce" 충돌 때문에 비움)가 추가된다는 것.
- **Android:** 생성된 `android/`에서 `usesCleartextTraffic="true"`는 `src/debug`·`src/debugOptimized` 매니페스트에만 있고 `main`에는 없다(targetSdk 28+ 기본값 false). 별도 설정 불필요.
- **확인:** 릴리스 빌드 후 `plutil -p <App>.app/Info.plist | grep -A3 NSAppTransportSecurity`에 `NSAllowsLocalNetworking`이 없어야 한다. Debug 빌드에는 있어야 한다(Metro 연결).
- **인증서 피닝(권고, 미구현):** 서버 도메인·인증서 교체 주기가 정해지면 공개키(SPKI) 피닝을 검토한다. iOS는 Info.plist `NSPinnedDomains`(config plugin으로 추가, iOS 14+), Android는 Network Security Config `<pin-set>`(+ `expiration`)으로 네이티브 계층에서 걸 수 있어 JS 라이브러리가 필요 없다. 교체 대비 백업 키를 최소 1개 함께 넣고, 핀 불일치 시 앱이 영구히 막히지 않도록 만료일·강제 업데이트(`UPDATE_REQUIRED`) 경로를 먼저 준비한다.

## 9. 오류 보고: Sentry (2026-12-13)

구현: `shared/observability/sentry.ts`(초기화·API 실패 보고), `shared/observability/sentry-policy.ts`(분류·정리, `__tests__/sentry.test.ts`), 호출은 `shared/api/client.ts` `send()` 한 곳, 루트 `src/app/_layout.tsx`(`initSentry()` + `Sentry.wrap`, 라우트 `ErrorBoundary`가 잡은 렌더 오류는 `captureException`).

- **켜는 조건:** `Sentry.init`은 항상 부르고 `enabled`는 `EXPO_PUBLIC_SENTRY_DSN`(`env.ts`, 선택)이 있을 때만 참(없으면 아무것도 보내지 않는다, `Sentry.wrap` 경고 방지). DSN은 `.env.production.local`(git 제외, 출시용 빌드만 읽음)이나 빌드 환경 변수에 두고 코드에 쓰지 않는다. 개발 빌드는 DSN이 없어 보내지 않는다(개발 오류가 운영 이슈·알림에 섞이지 않게). 프로젝트: Sentry 조직 `korpay-za` / 프로젝트 `merchant-app`(2026-12-13 새로 만듦).
- **성능 측정(2026-12-13 사용자 승인):** `tracesSampleRate` 운영 0.1·개발 1.0. 앱 시작·화면 이동(`reactNavigationIntegration` + 화면 표시 시간, 경로 파라미터는 `sendDefaultPii: false`라 안 붙음)·화면 끊김·API 시간. 성능 이벤트도 `beforeSendTransaction`에서 같은 정리를 거친다. 프로파일링·세션 리플레이·로그 수집은 끈다.
- **이벤트:** 앱 크래시·잡히지 않은 JS 예외(SDK 기본), HTTP 5xx(503 `MAINTENANCE` 제외, problem+json이 아닌 5xx 포함), `INVALID_RESPONSE`(200 본문이 DTO 스키마와 다름 = 계약 위반). `sampleRate: 1.0`, 같은 오류 반복은 기본 `dedupeIntegration`이 거른다.
- **breadcrumb만:** 그 밖의 모든 API 실패(모든 4xx, 모르는 코드, 프록시·WAF HTML 4xx, `MAINTENANCE`, `TIMEOUT`, `NETWORK_ERROR`), 레벨 `warning`. 데이터는 `method`, 쿼리 없는 `path`, `status`, `code`, `server_trace_id`뿐. 서버 `detail`·`data`는 보내지 않는다. 성공한 호출도 `api` breadcrumb(레벨 `info`, `method`·`path`·`status`·`server_trace_id`)를 남겨 오류 앞의 흐름을 보여준다(`reportApiSuccess`).
- **서버 추적 연결:** 응답 헤더 `X-Request-Id` = OpenTelemetry traceId(소문자 hex 32자, `/^[0-9a-f]{32}$/`만 수락, 서버 반영 전에는 없을 수 있음). breadcrumb `data.server_trace_id`와 이벤트 태그 `server_trace_id`로 싣는다. 앱은 서버로 추적 헤더(`sentry-trace`·`baggage`·`traceparent`)를 보내지 않는다(`tracePropagationTargets: []`, 성능 측정을 켜도 헤더는 보내지 않는다).
- **사용자 ID:** Analytics와 같은 `analyticsId`(서버가 준 무작위 UUID)만 `Sentry.setUser({ id })`로 단다(`identifyAnalyticsUser`가 함께 부름, `clearAnalyticsUser`가 `setUser(null)`). `beforeSend`는 `user`에서 UUID 형식 `id` 하나만 남기고 ip·geo·이메일·이름 등 나머지는 버린다(키 이름 `id`를 지우는 일반 정리보다 뒤에 따로 넣는다).
- **문의용 오류 코드:** 루트 `ErrorBoundary`가 잡은 렌더 오류는 오류 객체마다 한 번 `captureException`하고, 이벤트 ID 앞 8글자를 오류 화면(`shared/ui/error-screen`)에 "오류 코드 xxxxxxxx"(길게 눌러 복사, iOS)로 보인다. 보내지 않는 빌드(DSN 없음)는 Sentry에 없는 ID라 보이지 않는다. `beforeSend`가 모든 이벤트에 태그 `support_code`(같은 8글자)를 달아 사용자가 불러 준 코드로 찾는다. 토스트에는 넣지 않는다.
- **웹 오류(2026-12-20):** 웹 탭이 브리지 `error.report`로 알린 오류는 `reportWebError`(`use-web-tab.ts`에서 호출)가 `captureMessage('web <code>')`(level `error`)로 보낸다. 태그 `web_tab`·`web_code`·`web_version`, `API_ERROR`면 `api_status`·`api_code`. fingerprint `['web', code, apiStatus ?? '', apiCode ?? '']`. 같은 `beforeSend` 정리와 `enabled`(DSN) 조건을 따른다. 경로·메시지·스택은 계약에 없다(`docs/architecture/webview.md` 표).
- **Firebase Crashlytics는 쓰지 않는다:** 크래시 핸들러(신호·예외 핸들러)는 앱에 하나만 둔다. Crashlytics와 Sentry 네이티브 SDK를 함께 넣으면 서로 핸들러를 덮어써 한쪽 보고가 빠지거나 중복된다. 크래시·오류는 Sentry만, Firebase는 Analytics만.
- **보내지 않는 것:** `sendDefaultPii: false`, 사용자 정보(`analyticsId` UUID 말고는 로그인 아이디 포함 모두), 요청·응답 헤더(`Authorization` 포함)·본문·쿠키·쿼리 문자열, 토큰·비밀번호·인증번호·`deviceSecret`·`deviceId`·설치 식별자처럼 보이는 키, JWT 모양 문자열. 세션 리플레이·스크린샷·뷰 계층·프로파일링·세션 추적(설치 식별자 포함) 끔. console breadcrumb 끔.
- **네이티브 초기화(2026-12-13 사용자 승인):** JS가 뜨기 전(앱 시작 직후) 크래시도 받으려고 Sentry Expo 플러그인 `useNativeInit`(iOS `AppDelegate` `RNSentrySDK.start()`, Android `MainApplication` `RNSentrySDK.init(this)`)과 `options`(prebuild가 프로젝트 루트에 `sentry.options.json`을 만들고 빌드 스크립트가 앱에 넣음)를 쓴다. DSN은 저장소에 두지 않는다: `app.config.ts`가 prebuild 환경에 `EXPO_PUBLIC_SENTRY_DSN`이 있을 때만 이 둘을 켠다. `sentry.options.json`은 git 제외(DSN 포함).
  - 출시용 prebuild: `npx expo prebuild`는 `.env.production.local`을 읽지 않는다(SDK 58은 명령마다 `NODE_ENV`를 정해 셸 값을 덮어쓰고, prebuild는 로컬에서 항상 개발 모드, EAS Build만 운영 모드: https://docs.expo.dev/guides/environment-variables/ ). 그래서 `NODE_ENV=production npx expo prebuild`도 통하지 않는다.
    - **로컬 출시용 = `npm run prebuild:release`**(`scripts/prebuild-release.mjs`): Node 내장 `process.loadEnvFile`로 `.env.production.local`을 환경에 넣고 `npx expo prebuild --clean`을 실행한다(추가 인자는 `npm run prebuild:release -- --platform ios`처럼 넘김). 파일이 없거나 `EXPO_PUBLIC_SENTRY_DSN`이 비어 있으면 네이티브 초기화 없이 빌드하지 않고 오류(종료 코드 1)로 멈춘다. `SENTRY_AUTH_TOKEN`은 `.env.local`에 두면 prebuild(개발 모드)가 함께 읽는다.
    - **EAS Build(Expo 클라우드, 도입 시):** EAS는 git 제외 파일(`.env*.local`)을 올리지 않고 prebuild를 직접 실행하므로 이 스크립트를 쓰지 않는다. EAS 환경 변수(`production` 환경)에 `EXPO_PUBLIC_SENTRY_DSN`(공개 범위 plain text/sensitive)과 `SENTRY_AUTH_TOKEN`(공개 범위 **secret**)을 등록한다: https://docs.expo.dev/eas/environment-variables/
    - JS 번들(출시용 빌드)은 지금처럼 `.env.production.local`에서 DSN을 받는다.
  - 개발 prebuild(DSN 없음): 네이티브 초기화 코드도 파일도 없다. 남은 `sentry.options.json`은 `plugins/withoutSentryOptionsFile.js`가 지운다(Sentry 빌드 스크립트는 파일이 있으면 Debug 빌드에도 넣는다). 출시용으로 prebuild한 `ios/`·`android/`로 Debug를 빌드하면 개발 오류가 `production`으로 보내지므로 개발 전에 다시 `npx expo prebuild --clean`한다.
  - 옵션은 JS `initSentry()`와 같게 둔다(`environment: 'production'`, `sampleRate` 1.0, `tracesSampleRate` 0.1, `sendDefaultPii: false`, 스크린샷·뷰 계층·리플레이·세션 추적 끔). 이중 초기화가 아니다: Sentry 문서(Capture App Start Errors)대로 JS `Sentry.init`이 뜨면 네이티브 SDK를 "파일 옵션 위에 JS 옵션을 합쳐" 다시 초기화하므로 `autoInitializeNativeSdk`는 기본값(`true`)으로 둔다(`false`는 파일 없이 네이티브를 직접 초기화할 때 쓰는 것). 값이 어긋나면 환경·릴리스가 둘로 갈라진다.
- **한계:** 정리(`beforeSend`/`beforeBreadcrumb`)는 JS 이벤트에만 걸린다. 네이티브가 잡은 크래시(JS 로드 전 크래시, 네이티브 코드 크래시)는 JS 정리를 거치지 않고 네이티브 SDK 옵션(`sentry.options.json`, JS가 뜬 뒤에는 JS 옵션이 합쳐진 값: `sendDefaultPii: false` 등)만 적용된다.
- **소스맵·디버그 파일 업로드:** 출시용 빌드 때 `SENTRY_AUTH_TOKEN`(조직 키, 권한 `org:ci` = 업로드만, 이름 `merchant-app-build-upload`)으로 자동 업로드한다. 키는 `.env.local`(git 제외)이나 빌드 환경 변수에만 두고, 앱에 들어가는 `EXPO_PUBLIC_*`·`app.config.ts`에는 넣지 않는다.

## 10. 사용 분석: Firebase Analytics (2026-12-13)

구현: `shared/observability/analytics.ts`(모듈 API 래퍼, 화면 추적 훅), `shared/observability/screen-name.ts`(`__tests__/analytics.test.ts`), 루트 `src/app/_layout.tsx`(`initAnalytics()` + `useScreenTracking()`), 로그인 `features/auth/session/model/session-store.ts`(`completeSignIn`·`signOutLocally`). 설정: `firebase.json`, `app.config.ts`(`@react-native-firebase/app`·`/analytics`, `expo-build-properties` iOS `useFrameworks: "dynamic"`: RNFirebase v27이 SPM 전용이라 필수).

- **수집 범위:** 릴리스 빌드만(`firebase.json` `analytics_auto_collection_enabled: false` + 시작 시 `setAnalyticsCollectionEnabled(!__DEV__)`). 개발 빌드 데이터는 섞이지 않는다. 개발 중 확인이 필요하면 별도 결정 후 DebugView(iOS `-FIRDebugEnabled`, Android `adb shell setprop debug.firebase.analytics.app <package>`)를 쓴다.
- **화면 조회:** Expo Router 세그먼트에서 만든 이름(그룹·`[id]`·`index` 제외, 루트는 `home`)으로 `logScreenView` 한 곳. 자동 화면 보고는 끔(`google_analytics_automatic_screen_reporting_enabled: false`). WebView 탭(거래·정산·전체메뉴)은 그 탭 화면(`transactions`·`settlement`·`menu`) 하나로 센다. 웹 안은 계측하지 않는다.
- **이벤트:** Firebase 권장 `login`(`method`: `otp`·`biometric`·`temp_password`(임시비밀번호 변경으로 로그인 완료)·`password`(이전 서버의 `POST /api/auth/login` 바로 `SUCCESS` 호환)). 탭 진입은 화면 조회로 이미 세므로 별도 이벤트가 없다.
- **사용자 ID(`analyticsId` 계약, 서버 f60889d):** 토큰을 주는 응답(otp/verify·biometric/verify·password/temp의 `step: SUCCESS`, `POST /api/users/me/password`의 `{ accessToken, analyticsId }`)의 최상위 `analyticsId`(UUID v4 소문자, 사용자마다 고정, 무작위). 선택 필드이며 UUID가 아니면 버리고 로그인은 진행한다(`schemas.ts`). 응답을 수락하고 토큰이 적용된 뒤에만 `setUserId`, 로그아웃·세션 종료(`signOutLocally`)는 `setUserId(null)`. 로그인 아이디는 보내지 않는다.
- **보내지 않는 것:** 광고 ID(Android `google_analytics_adid_collection_enabled: false`, iOS IDFA는 `withoutAdIdSupport`로 AdSupport 없이 `FirebaseAnalyticsCore` 링크, ATT 프롬프트 없음), Android ID(`google_analytics_ssaid_collection_enabled: false`), IDFV(`analytics_idfv_collection_enabled: false`), 광고 네트워크 등록(`google_analytics_registration_with_ad_network_enabled: false`), 광고 동의 기본값 거부(`analytics_default_allow_ad_storage`·`ad_user_data`·`ad_personalization_signals: false`, `analytics_storage`만 허용). 이벤트 파라미터에 로그인 아이디·가맹점 번호·사업자 번호·전화번호·카드 정보·금액을 넣지 않는다. Firebase 앱 인스턴스 ID는 SDK가 계속 만든다(분석에 필수).
- **설정 파일:** `GoogleService-Info.plist`(iOS)·`google-services.json`(Android)을 저장소 루트에 둔다. git 제외(`.gitignore`, 조직 규칙: API 키 커밋 금지). **파일이 없으면 `npx expo prebuild`가 실패한다**(`ENOENT … GoogleService-Info.plist`): 각 개발자·CI가 Firebase 콘솔에서 받아 둔다. EAS를 쓰게 되면 파일 환경 변수로 옮긴다.
- **기존 스토어 앱 업데이트(2026-12-13 사용자 결정):** 예전 RN CLI 앱(mms-mobile)을 같은 고유 이름으로 업데이트한다: Android `com.korpay.mms`, iOS `com.mmsmobile`, 버전 2.0.0(예전 1.4.1, Android versionCode 41 다음 42). Firebase는 예전 앱의 프로젝트를 그대로 써서 분석 기록을 잇는다. Android 출시 서명 키(업로드 키스토어)는 저장소 밖에서 관리한다(`android-signing.md`). **2026-12-20 사용자 결정으로 대체: 옛 앱 업데이트가 아니라 새 스토어 앱으로 출시한다. 패키지명·번들 ID는 `com.korpay.merchant`로 바꾼다(`docs/pending-decisions.md` T13).**
- **스토어·정책 갱신 필요:** 개인정보 처리방침(분석 도구·수집 항목·제3자 Google), Google Play 데이터 보안(앱 활동: 앱 상호작용, 기기 또는 기타 ID: Firebase 앱 인스턴스 ID, 용도 분석, 전송 중 암호화), App Store 개인정보 라벨(Usage Data > Product Interaction, Identifiers > User ID(`analyticsId`)·Device ID(앱 인스턴스 ID), 용도 Analytics, 추적에 사용 안 함).
