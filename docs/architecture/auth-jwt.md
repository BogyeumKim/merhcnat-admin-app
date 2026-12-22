# 인증(JWT) 설계

백엔드 JWT는 아직 없다. 이 문서는 확정된 정책과 그에 맞는 클라이언트 설계다. API 클라이언트 코드는 계약이 정해진 뒤에 만든다.

## 확정된 정책 (사용자 결정)

- **refresh token 없음.** 서버도 만들지 않는다.
- **앱을 실행하면 항상 로그인이 필요하다.** 토큰은 어디에도 저장하지 않는다 (메모리에만). 앱 종료/강제 종료 = 로그아웃.
- **생체 인증 로그인은 crypto-bound로만**(2026-12-02 승인, 이전 "로그인에 쓰지 않는다"를 대체): 하드웨어 키로 서버 챌린지를 서명하고 매번 새 토큰을 받는다(`docs/architecture/biometric-login.md`). 아래 "생체 인증 게이트"(`requireBiometric`)는 로그인과 별개인 화면 개인정보 게이트로 남는다.
- 유휴 연장은 **서버 쪽에서만** 한다: 요청마다 서버가 세션(Redis) TTL을 늘리고 토큰은 그대로다. 일반 API 응답은 새 토큰을 싣지 않는다. 토큰 절대 수명은 12시간(2026-12-20, 이전 24시간)이며 만료는 401로 온다 (2026-11 서버 확정).
- 새 토큰은 두 경우에만 발급된다: 로그인 완료(`POST /api/auth/login` 등록 기기, `POST /api/auth/otp/verify`, `POST /api/auth/password/temp`)와 `POST /api/users/me/password`. 둘 다 200 응답 본문 최상위 **`accessToken`**으로 온다(2026-11-23 envelope 제거).

현재 코드: 토큰은 `shared/api/session-token.ts`의 zustand vanilla store(메모리, `persist` 없음)에 있고, 로그인 상태(`userType`)는 `features/auth/session/model/session-store.ts`에 있다.

**SecureStore가 아니라 메모리(zustand)인 이유:** SecureStore는 "다음 실행에도 남겨야 하는 비밀"(refresh token, 자동 로그인)용이다. 이 앱은 refresh token이 없고 실행마다 로그인하므로 토큰을 디스크에 둘 이유가 없다. 저장하면 앱 종료 후에도 Keychain/Keystore에 유효 토큰이 남아 탈취 표면만 늘고, 매 요청마다 비동기 읽기 비용도 생긴다. 앱 종료 = 메모리 소멸 = 로그아웃이 정책과 정확히 일치한다.

## 생체 인증 게이트 (2026-12-02 사용자 결정·구현)

이 게이트는 **로그인에 쓰지 않는다**(생체 인증 로그인은 서버가 서명을 검증하는 별도 흐름, `biometric-login.md`). 토큰은 메모리 전용이라는 정책은 그대로다. 이 게이트는 로그인한 뒤 민감한 앱 내 동작 앞에 두는 **재사용 게이트**다(첫 사용처 예정: 설정 > 홈 금액 숨기기 토글, 아직 미구현).

- API: `features/auth`의 `requireBiometric(): Promise<BiometricGateResult>`(`biometric/model/biometric-gate.ts`). 결과는 `'verified' | 'cancelled' | 'unavailable' | 'lockedOut' | 'failed'`이고 사용자 취소를 포함해 예외를 던지지 않는다. 호출하는 화면 훅이 결과에 따라 안내(토스트 등)를 정한다.
- 범위: **현재 로그인 세션 동안 한 번.** 성공한 세션 세대(`getSessionGeneration()`)를 메모리에만 기억하고, 같은 세션의 다음 호출은 프롬프트 없이 `verified`. `signOutLocally()`(사용자 로그아웃·401·차단·유휴 만료 모두 이 경로)가 `resetBiometricGate()`로 지우고, 앱 종료는 메모리 소멸로 초기화된다. 디스크에 저장하지 않는다. 프롬프트가 떠 있는 동안 세션이 끝나면 그 결과는 `cancelled`로 버린다. 동시에 여러 번 불러도 프롬프트는 하나(진행 중 promise 공유).
- 수단: `disableDeviceFallback: false` — 생체가 없거나 등록되지 않았으면 기기 암호(PIN·패턴·암호)로 확인한다(iOS `LAPolicy.deviceOwnerAuthentication`, Android `BIOMETRIC_WEAK | DEVICE_CREDENTIAL`). 기기 잠금이 전혀 없으면 `unavailable`(iOS `passcode_not_set`, Android `not_enrolled`).
- Android `biometricsSecurityLevel: 'weak'`: 키(CryptoObject)를 풀지 않는 화면 확인이라 Class 2(잠금 화면 해제 수준)로 충분하고, `'strong'` + 기기 암호 조합은 androidx.biometric이 API 28·29에서 지원하지 않아 프롬프트 생성이 실패한다(minSdk 24). 키를 생체에 묶는 기능이 생기면 별도 흐름으로 Class 3를 쓴다.
- 문구: 프롬프트 `auth.biometric.prompt`, 취소 `common.cancel`(ko/en). iOS Face ID 권한 문구(`app.config.ts` `faceIDPermission`)는 "민감한 정보를 보이거나 숨기기 전 본인 확인" 용도이며 바꾸면 네이티브 재빌드(prebuild)가 필요하다.
- 이 게이트는 클라이언트 UX 보호다. 서버 데이터 접근 권한은 여전히 토큰으로 서버가 판단한다.

### 보안 모델 (2026-12-02 보안 검토)

**화면 개인정보 게이트이지 권한 경계가 아니다.** OWASP MASTG의 구분으로 이 게이트는 **event-bound** 로컬 인증이다(OS가 "성공" 이벤트만 알려 주고 그 결과가 JS 메모리의 값으로 남는다). MASTG는 event-bound 방식이 루팅·탈옥·후킹(Frida 등) 환경에서 콜백 조작으로 우회된다고 설명하고, 우회가 곤란해야 하는 경우에는 생체 인증으로만 풀리는 Keystore/Keychain 키를 쓰는 **crypto-bound** 방식을 권한다(MASVS-AUTH-2 "플랫폼 모범 사례에 따른 로컬 인증", MASVS-AUTH-3 "민감한 동작의 추가 인증").

| 보장한다 | 보장하지 않는다 |
| --- | --- |
| 잠금이 풀린 폰을 잠깐 집어 든 사람·어깨 너머로 보는 사람이 기기 잠금(생체·기기 암호) 없이 그 동작을 하지 못한다 | 루팅·탈옥·후킹 환경에서의 우회(시작 시 루팅·탈옥 검사가 흔한 경우를 막지만 숨긴 루팅·실행 중 붙인 후킹은 못 막는다, `device-binding.md`) |
| 세션이 끝나면(로그아웃·401·유휴·차단) 확인 기록과 떠 있는 프롬프트(Android)가 사라진다 | 서버 데이터 보호: 금액은 확인 여부와 무관하게 API 응답과 거래·정산 WebView 탭에 그대로 있다 |
| 기기 암호를 아는 사람 = 기기 주인으로 본다(잠금 화면과 같은 기준) | 생체 등록 변경 감지(iOS `evaluatedPolicyDomainState`, Android 키 무효화): 기기 암호 폴백을 허용하고, 생체 추가에는 어차피 기기 암호가 필요해 의미가 없다. crypto-bound 흐름을 만들 때 다룬다 |

규칙
- 서버 데이터 접근·쓰기 동작(정산 계좌 변경, 결제 취소 등)을 이 게이트에 맡기지 않는다. 그런 동작은 서버가 검증하는 재인증(step-up)이 필요하다(`docs/pending-decisions.md` 15번, 미결정).
- 확인 결과를 헤더·본문으로 서버에 보내지 않는다. 서버도 이런 자기 신고 값을 받지 않는다(서버가 읽는 헤더는 `Authorization`, `X-App-Platform`, `X-App-Version`뿐, 서버 세션 확인 2026-12-02).
- 금액 숨기기/보이기는 표시 설정이다. 서버가 강제하지 않는다(서버 세션 의견 일치). 게이트는 "보이기"(숨김 해제) 쪽에만 둔다: 숨기는 것은 누구나 해도 된다.
- 결과·오류 내용(`warning`)을 로그에 남기지 않는다.
- 동시성: 진행 중인 시도 하나를 공유하고, 세션 종료(`resetBiometricGate`)가 그 공유를 끊고 Android 프롬프트를 닫는다(`cancelBiometricPrompt`, iOS는 취소 API가 없어 결과만 버린다). 로그인 세션이 없으면 프롬프트를 띄우지 않는다.
- 앱의 15분 유휴 로그아웃은 서버 유휴 만료보다 늦어서는 안 된다(먼저 끝나는 것은 괜찮다). 백그라운드 복귀 때 다시 묻는 것도 같은 화면 게이트일 뿐이라 지금 범위(세션당 한 번)를 유지한다.

## 토큰 수신 (현재 구현)

- `shared/api/client.ts`의 `apiTokenJson`만 토큰을 다룬다(위 4개 엔드포인트). 일반 `apiJson`은 응답에서 토큰을 읽지 않는다.
- 토큰은 검증된 본문 `accessToken`에서만 읽는다. 없거나 빈 값이면 스키마가 `INVALID_RESPONSE`로 거부한다. 이전 계약의 `Access-Token` 응답 헤더 폴백은 서버 전환이 끝나 제거했다(2026-11-23).
- 적용 시점: 호출자가 응답 전체(`step`별 zod 스키마, 기기 비밀키 저장)를 수락한 뒤 `adoptIssuedToken`으로 한 번. 요청 이후 로그아웃했으면(세션 세대가 다르면) 적용하지 않고, 그때 로그인 mutation의 `assertTokenIssued()`가 `INVALID_RESPONSE`로 로그인을 막는다.
- 호출자가 `signal`로 요청을 중단했으면 응답이 이미 왔어도 적용하지 않는다. 인증 시트의 `otp/verify`·`biometric/verify`와 임시비밀번호 변경(`password/temp`)은 challenge별 `AbortController`(`features/auth/shared/model/challenge-holder.ts`)의 `signal`을 넘기므로, 사용자가 화면을 떠난 뒤(X·Android 뒤로가기) 늦게 온 `SUCCESS`는 토큰을 남기지 않고 로그인도 완료하지 않는다(`requestWithChallenge`·`requestWithTempPassword`가 결과를 `ChallengeCancelledError`로 바꾸고 mutation은 화면에 알리지 않음). 임시비밀번호는 서버에서 이미 바뀌었을 수 있으며, 그때는 새 비밀번호로 로그인한다. 검사: `__tests__/auth-cancel.test.ts`.
- 로그인한 채 비밀번호 변경을 강제하는 상태는 없다. `SUCCESS`의 변경 요구 플래그는 서버가 항상 `false`로 보내 앱이 읽지 않으며, 바꿔야 하는 계정은 토큰 없이 `PASSWORD_CHANGE_REQUIRED`로만 온다(2026-11-29).
- 토큰은 메모리에만 두고 로그에 남기지 않는다.

## 슬라이딩 만료 설계 (초기 조사, 서버가 서버 쪽 TTL 연장으로 확정해 아래 "응답마다 교체"는 쓰지 않는다)

조사 요약 (출처 대부분 문서/블로그. 같은 개념이 여러 곳에서 반복):

- **슬라이딩 + 절대 상한**이 표준 조합이다. 활동할 때마다 수명을 늘리되, 총 수명에 상한을 둬서 계속 쓰면 영원히 안 끊기는 일을 막는다 (IdentityServer 문서: 슬라이딩 + 절대 만료 둘 다 둔다). **서버에 절대 상한을 두도록 요청한다** (예: 근무시간 기준 상한).
- "남은 시간이 임계값 이하면 응답 헤더로 새 토큰을 내려준다"는 방식은 약한 출처 하나만 있었고 실제 제품으로 검증하지 못했다. 다만 레거시 앱이 이미 응답 `Authorization` 헤더로 토큰을 교체하는 방식이라 팀에 익숙하다.

JWT의 `exp`는 서명된 토큰 안에 있어서 **수명을 늘리려면 새 JWT를 발급**해야 한다. 따라서:

| 항목 | 설계 |
| --- | --- |
| 새 토큰 전달 | 로그인 완료·비밀번호 변경 응답 본문의 `accessToken`(`docs/backend-contract/app-migration-server-login.md`). 일반 응답은 토큰을 싣지 않는다 |
| 교체 위치 | API 클라이언트가 세션 저장소(메모리)를 갱신. React 밖에서도 접근 가능해야 한다 (zustand 비영속 store 등) |
| 병렬 요청 | 일반 응답이 토큰을 바꾸지 않으므로 해당 없음. 비밀번호 변경 뒤 이전 토큰은 `SESSION_REPLACED` |
| 사용자 로그아웃 | 확인 → `signOut()`: `POST /api/auth/logout`(최대 3초, 실패·401·503·점검 모두 조용히 무시) → `signOutLocally()`. 기다리는 동안 다른 경로가 이미 로그아웃했으면(세션 세대 변경) 덮어쓰지 않는다 |
| 401 | 즉시 로그아웃 + 로그인 화면. 재시도/refresh 없음. 로그아웃 시 **쿼리 캐시도 비운다** (다음 사용자에게 데이터가 남지 않게) |
| 로그인 중 계정 상태 오류 (2026-11-29) | 400 `ACCOUNT_LOCKED`·`ACCOUNT_SUSPENDED`(어느 API든): `routeBlockingError`가 스택을 안내 화면 하나로 바꾼 뒤(`dismissAll` + `replace`) 로컬 로그아웃(안내 없음). [로그인 화면으로]·Android 뒤로가기는 새 로그인 화면. 설정 > 비밀번호 변경의 400 `LOGIN_NOT_ALLOWED`: `use-change-password`가 `signOutLocally('notAllowed')` → 로그인 화면 안내. 로그인 화면의 `LOGIN_NOT_ALLOWED`는 인라인 그대로 |
| 앱 백그라운드 | 포그라운드 복귀 시 마지막 활동 후 15분(서버 유휴 TTL)이 지났으면 서버 호출 전에 로컬 로그아웃 + 만료 안내(구현, 아래 "포그라운드 복귀") |
| WebView | 웹이 API를 호출하며 서버가 새 토큰을 내려주면 **네이티브가 모르게 된다.** 웹 → 앱 브리지로 새 토큰을 전달하거나, 웹 호출은 앱이 중계하는 방식 중 택해야 한다 (`webview.md`) |
| 요청 | `Authorization: Bearer <access>`. URL/쿼리/로그에 토큰 금지 |
| payload | 개인정보를 claim에 넣지 않는다. 앱은 payload를 데이터 출처로 쓰지 않고 `exp`는 UX용 |

## 포그라운드 복귀 (2026-11-29 구현)

`features/auth/session/model/app-foreground.ts`의 `handleAppForeground()`를 `core/providers/query-provider.tsx`의 AppState 리스너가 `active`일 때 **`focusManager.setFocused(true)`보다 먼저** 부른다. 로그인 상태일 때만 동작한다.

1. **유휴 로그아웃(보안):** 마지막 활동(`shared/api/session-activity.ts`: 토큰을 실은 앱 API 성공 + 웹 브리지 `session.activity`, 로그인 완료 시 `resetSessionActivity()`로 초기화)에서 `SESSION_IDLE_MS`(`shared/config/session.ts`, 15분 = 서버 유휴 TTL `SESSION_IDLE_MINUTES`) 이상 지났으면 `signOutLocally('expired')`. 401 `SESSION_EXPIRED`와 같은 경로라 로그인 화면이 같은 만료 안내를 먼저 보이고 쿼리 캐시가 비워진다. 캐시를 비운 뒤 focus가 켜지므로 refetch 요청이 나가지 않는다(경쟁 없음). 서버 로그아웃 API는 부르지 않는다(서버 세션은 이미 TTL로 끝났다).
   - 시계: 벽시계(`Date.now`)와 단조 시계(`performance.now`)를 함께 기록하고 경과 시간은 **둘 중 큰 값**이다. 기기 시계를 되돌려도 단조 시계가 경과를 잡고, 기기 잠자기로 단조 시계가 멈춰도 벽시계가 잡는다. 시계를 앞으로 돌리면 일찍 로그아웃된다(안전한 쪽). 활동 순서는 단조 시계로 비교한다. 웹이 보낸 미래 시각은 지금으로 자른다.
   - 판단의 주체는 여전히 서버다(이 검사는 이전 사용자의 화면이 다시 보이지 않게 하는 클라이언트 보조 조치). 포그라운드에 둔 채 15분 지나면 다음 요청의 401로 끝난다.
   - 개발 빌드만 `EXPO_PUBLIC_DEV_IDLE_SECONDS`로 기준을 줄여 확인할 수 있다(`env.ts`, 릴리스에서는 무시, 안내 문구의 15분은 그대로).
2. **알림 권한 재동기화:** 아직 로그인 상태면 `resyncDevicePushIfChanged()`(`session/model/device-push.ts`): 권한을 **읽기만**(요청 프롬프트 없음) 하고, 마지막으로 서버에 반영한 허용 여부(메모리 `syncedGranted`)와 다를 때만 로그인 때와 같은 `POST /api/devices/me`(허용이면 `expoPushToken`, 아니면 `pushEnabled: false`)를 보낸다. 반영 실패·세대 변경이면 값이 `null`로 남아 다음 복귀 때 다시 보낸다. 진행 중이면 건너뛴다. Android에서 OS가 알림 권한을 회수하면 프로세스가 종료되므로(실측) 끔 방향은 다음 실행의 로그인 동기화가, 켬 방향은 이 재동기화가 맡는다.

## 서버에 확인할 계약

1. ~~새 토큰 헤더·임계값·절대 상한~~ 확정: 일반 응답은 토큰 없음(서버 TTL 연장), 새 토큰은 본문 `accessToken`, 절대 수명 12시간(2026-12-20 변경).
2. ~~이전 토큰 병렬 허용~~ 해당 없음(일반 요청은 토큰을 바꾸지 않음).
3. ~~로그아웃 시 서버 측 폐기~~ 확정(2026-11-29): `POST /api/auth/logout`이 서버 세션을 지운다(이후 그 토큰은 401). 사용자가 확인한 로그아웃만 호출하고 결과와 무관하게 로컬 로그아웃한다(`features/auth/session/model/sign-out.ts`, 계약 문서 5번).
4. 로그인 응답 코드 체계와 오류 형식 (`api-conventions.md`).
5. 기기 바인딩/추가 인증 응답 (`device-binding.md`, `docs/backend-contract/app-migration-server-login.md`).

## 레거시 참고

레거시도 토큰을 메모리에만 두고 응답 헤더로 교체하며 401이면 로그아웃했다 (자동 로그인 없음). 새 앱 정책과 같은 방향이라 동작 이전이 쉽다. 레거시는 로그인 ID/비밀번호를 Keychain에 저장하는 코드가 있었는데, 새 앱은 계승하지 않는다 (앱 실행마다 로그인 필수 정책과 충돌).
