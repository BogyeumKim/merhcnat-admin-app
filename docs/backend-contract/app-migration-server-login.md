# 서버 계약: app-migration-server 로그인 + OTP (앱이 요청하는 형식)

앱의 `realAuthApi`(`features/auth/login/api/auth-api.ts`)가 이 서버를 기준으로 요청한다. 서버 코드는 별도 저장소(`app-migration-server`, Spring Boot)이고, 이 문서는 앱이 기대하는 값만 적는다. 값은 모두 더미다. 이전 계약(login 200 + `Access-Token`, 매 요청 userId+password)은 폐기됐다.

## 흐름

```
login ──(step: SUCCESS)───────────────────────────────▶ 로그인 완료 (accessToken)
  │ step: MFA_REQUIRED + challengeToken
  ▼
[deviceState NONE/CHANGED면 새 기기 안내] → loginType 1: 채널 선택(KAKAO/SMS) → otp/send → 코드 입력
                                         → loginType 0: 바로 코드 입력(TOTP)
  ▼
otp/verify ──────────────────────────────────────────▶ 로그인 완료 (accessToken, 서버가 기기 등록/교체)
```

## 응답 형식 (2026-11-23 변경)

- **성공(200)은 envelope가 없다**: DTO가 곧 본문이다. null 필드는 생략된다. 200 외 2xx는 쓰지 않는다(받으면 `INVALID_RESPONSE`).
- **로그인 단계 API**(`login`, `otp/verify`, `password/temp`)는 본문 **`step`**으로 다음 단계를 구분한다: `SUCCESS`(로그인 완료, `accessToken`, `message` 없음), `MFA_REQUIRED`, `PASSWORD_CHANGE_REQUIRED`(둘은 로그용 `message` 포함). 이전 계약의 `code` 판별자와 `data` 래퍼는 없어졌다.
- **실패(4xx/5xx)만 RFC 9457 ProblemDetail**(`application/problem+json`, `{ type, title, status, detail, code, data? }`)이다. 이전 `message`는 `detail`로 바뀌었고 code·data 모양은 그대로다. 필수값 누락은 400 `BAD_REQUEST` + `data.fieldErrors[{field, reason}]`. `data`에는 필요할 때만 `remainingAttempts`, `retryAfterSeconds`(점검이면 기간) 등이 온다.
- 분기: 성공은 **1차 status 200, 2차 본문 `step`**(로그인 단계 API만), 실패는 **1차 status, 2차 `code`**. 앱은 본문을 zod로 검증하고 `message`는 분기·화면에 쓰지 않는다 (문구는 앱이 `code`로 번역).
- 요청 본문이 있으면 `Content-Type: application/json`이 필수다(없으면 415). 앱 클라이언트는 본문이 있을 때 항상 붙인다.

## 액세스 토큰 위치 (2026-11-23 변경)

- 새 토큰은 **로그인 완료**(`login` 등록 기기 `step: SUCCESS`, `otp/verify`, `password/temp`)와 **`POST /api/users/me/password`** 응답 본문 최상위 **`accessToken`**(Bearer 없는 JWT 문자열)으로만 온다. 그 외 응답은 토큰을 싣지 않는다: 유휴 연장은 서버가 세션(Redis) TTL만 늘리고 토큰은 그대로이며, 절대 수명 12시간(2026-12-20, 이전 24시간) 뒤에는 401이다.
- 이전 계약의 `Access-Token` 응답 헤더는 서버 전환이 끝나 앱도 더 읽지 않는다(2026-11-23, 전환기 폴백 제거).
- `accessToken`이 없거나 빈 문자열인 `SUCCESS`·비밀번호 변경 응답은 계약 위반(`INVALID_RESPONSE`).
- 앱은 응답 전체(`step`별 스키마, `deviceSecret` 저장)를 수락한 뒤에만 토큰을 적용하고, 요청 이후 로그아웃했으면 적용하지 않는다(`shared/api/client.ts` `apiTokenJson`의 `adoptIssuedToken`). 토큰은 메모리 전용이며 로그에 남기지 않는다.

## 요청 / 응답

1. `POST /api/auth/login` `{ userId, password, device }`
   - `device`: `{ deviceId(≤64), platform: "IOS"|"ANDROID", osVersion?, deviceModel?, appVersion? }`, deviceSecret?, integrity? }` (`features/auth/session/model/device-info.ts`, `integrity`는 아래 "기기 무결성")
   - **200 `step: SUCCESS`** = 로그인 완료 (등록 기기 + loginType 1). `{ step, userId, accessToken, loginType, userType, deviceState: "MATCH", passwordChangeRequired, passwordChangeSkippable, passwordChangedAt, deviceSecret? }`. 변경 요구 플래그 두 개는 **항상 `false`**다(서버 main c93ea55 확정, "나중에 바꾸기" 기능 없음). 앱은 검증하지 않고 통과시키며 분기에 쓰지 않는다. 비밀번호를 바꿔야 하는 계정은 `SUCCESS`가 아니라 아래 `PASSWORD_CHANGE_REQUIRED`로만 온다
   - **200 `step: MFA_REQUIRED`** = 비밀번호 통과, 추가 인증 필요 (**로그인이 아님**). `{ step, message, userId, loginType, userType, deviceState: "NONE"|"MATCH"|"CHANGED", channels, lastUsedChannel?, challengeToken, registeredUserIdMasked?, deviceRegisteredToOtherAccount? }`.
   - **200 `step: PASSWORD_CHANGE_REQUIRED`** = 임시비밀번호·90일 만료. `{ step, message, userId, challengeToken, reason }`(아래 "보안 변경"). `challengeToken`은 5분이며, `otp/send`가 성공할 때마다 "새 OTP 만료 + 60초"까지 연장된다(로그인 후 최대 15분, 서버 DB가 관리, 토큰 값은 그대로). 상한을 넘기면 401 `CHALLENGE_EXPIRED` → 처음부터 로그인. 비밀번호 변경 토큰은 5분 고정.
     - `channels`: `[{ channel, destination }]`(서버가 마스킹: `010-****-0000`, `te****@example.com`). loginType 0 → `[{ channel: "TOTP" }]`(MATCH여도 항상). loginType 1 → `user.phone_number`가 NULL/''이 아니면 KAKAO·SMS, `user.email`이 NULL/''이 아니면 EMAIL(순서 KAKAO, SMS, EMAIL).
     - **둘 다 비어 있으면 `channels: []`**(같은 200 `step: MFA_REQUIRED`, 409 아님). 앱은 인증 시트에 "등록된 연락처가 없어요"를 보여주고 `otp/send`를 부르지 않는다.
     - `lastUsedChannel`: `user_info.last_otp_channel`(OTP 검증 성공 시 기록). 앱의 "최근 사용" 배지. 이력 없으면 생략.
     - 앱은 이전 형식(문자열 배열)도 받는다.
2. `POST /api/auth/otp/send` `{ challengeToken, channel: "KAKAO"|"SMS"|"EMAIL" }` → 200 `{ expiresInSeconds, resendAfterSeconds, remainingSends, maskedDestination, maskedPhone? }`(앱은 이전 이름 `maskedPhone`도 받음). 해당 채널 컬럼이 비어 있으면 400 `OTP_CHANNEL_INVALID`. 메일은 Outlook 발송.
3. `POST /api/auth/otp/verify` `{ challengeToken, channel: "TOTP"|"KAKAO"|"SMS", otp }` → 200 `step: SUCCESS`(login의 `SUCCESS`와 같은 본문, **`accessToken`** 포함) 또는 `step: PASSWORD_CHANGE_REQUIRED`. 서버가 이 시점에 기기를 등록/교체한다.
4. `POST /api/devices/me` (Bearer) `{ deviceSecret, expoPushToken?, pushEnabled? }` → 200 `{ updated: true }`. `notificationsEnabled`는 서버에서 제거됐다(보내도 무시, 허용 여부는 토큰 유무로 판단). 앱은 **로그인이 끝날 때마다**(바로 완료든 OTP 후든) 알림 권한을 확인(OS는 아직 선택 전일 때만 요청 창을 띄움)하고, 허용되면 `expoPushToken`을, 허용되지 않았으면(거부·나중에 OS 설정에서 끔) `pushEnabled: false`를 보낸다(2026-11-29: 서버가 이 기기의 푸시 토큰을 지움, 이미 비어 있어도 200). 둘을 함께 보내면 400 `BAD_REQUEST`(fieldErrors `pushOffWithoutToken`), 둘 다 없으면 변경 없음, `expoPushToken: null`은 지우지 않는다. 실제 토큰을 발급할 수 없는 동안은 `ExponentPushToken[<랜덤 22자>]` 임시 값을 보낸다(서버는 접두사와 길이 255 이하만 검사, expo_push_token은 UNIQUE라 값은 기기마다 고유해야 함). `user_info.push_enabled`(앱 내 알림 마스터 스위치, 1/0)는 이 API로 바뀌지 않는다. 필요하면 서버에 별도 API를 요청한다 (`features/auth/session/model/device-push.ts`). 실패해도 로그인에는 영향 없고 다음 로그인 때 다시 시도한다.
5. `POST /api/auth/logout` (Bearer, 본문 없음) → 항상 200 `{ loggedOut: true }`(멱등: 토큰 없음·무효·만료·대체된 토큰도 200이고 아무것도 지우지 않음). 현재 세션 토큰이면 서버 세션을 지우고, 그 토큰의 다음 요청은 401 `SESSION_EXPIRED`. Bearer가 있는데 Redis 장애면 503 `SESSION_STORE_UNAVAILABLE`, 버전 헤더 오류 400, 점검 503 `MAINTENANCE`. 앱(2026-11-29): **사용자가 확인한 로그아웃(전체메뉴)만** 호출한다. 최대 3초 기다린 뒤 결과와 무관하게 로컬 로그아웃(토큰·세션·쿼리 캐시)하고, 이 호출의 어떤 실패도 토스트·차단 화면(점검·업데이트)·세션 종료 안내로 보이지 않는다(`features/auth/session/model/sign-out.ts`). 점검·업데이트는 다음 로그인 시도가 다시 받아 화면을 띄운다. 강제 로그아웃(401, 잠김·정지, 점검·업데이트, `LOGIN_NOT_ALLOWED`)은 호출하지 않는다.

## 잠금 정책

비밀번호 오류와 OTP 오류를 합쳐 비밀번호 실패 횟수를 올리고, **5가 되는 요청부터 400 `ACCOUNT_LOCKED`(영구, 관리자 해제)**. 잠기는 순간인 5번째 오류 요청도 400 `ACCOUNT_LOCKED`이고(이전 401 `INVALID_CREDENTIALS`), 잠긴 계정은 비밀번호가 맞든 틀리든 항상 400 `ACCOUNT_LOCKED`다(2026-11-29). 1~4번째 오류는 401 `INVALID_CREDENTIALS`. 설정 > 비밀번호 변경(`POST /api/users/me/password`)의 `CURRENT_PASSWORD_INVALID`도 같은 카운트라 5번째에 400 `ACCOUNT_LOCKED`가 된다(아래 "단일 세션"). OTP 단계에 들어가도 카운트는 초기화되지 않고 **최종 로그인 성공에서만 0**. `remainingAttempts = 5 - 현재 카운트`. (`ACCOUNT_LOCKED_TEMP`, `OTP_ATTEMPTS_EXCEEDED`는 없어졌다.)

## 오류 (앱은 `errors.<code>`로 번역한다)

| HTTP / `code` | 앱 처리 |
| --- | --- |
| 401 `INVALID_CREDENTIALS` (login) | 폼 위 인라인 한 문장. **`data.remainingAttempts`는 로그인 화면에서 보여주지 않는다** (아래 주의) |
| 400 `ACCOUNT_LOCKED` (`data: { userIdMasked, lockedAt }`) | 안내 화면 `/account-locked` (관리자에게 문의, **재시도 버튼 없음**). 로그인/OTP 어느 단계에서든. `otp/send`·`otp/verify`에서 받으면 인증 시트를 닫고 로그인 화면 위에 띄운다(스택 [로그인, 안내], 아이디·비밀번호 유지). 해제 전까지 `otp/send`·`otp/verify`·login 모두 이 코드(비밀번호가 틀려도, 잠기는 5번째 시도 포함). 로그인 중(비밀번호 변경·보호 API)에 받으면 로컬 로그아웃 후 같은 [로그인, 안내] |
| 400 `ACCOUNT_SUSPENDED` | 정지 안내 화면 `/account-suspended` (재시도 없음). 로그인 중에 받으면 로컬 로그아웃 후 [로그인, 안내] |
| 400 `UNSUPPORTED_LOGIN_TYPE` | 인라인 |
| 400 `LOGIN_NOT_ALLOWED` ("로그인 권한이 없습니다.", 비밀번호는 맞지만 계정 상태가 "사용 중"이 아님, 2026-11-23 추가) | 로그인 화면: 인라인. 로그인 중 `POST /api/users/me/password`: 로컬 로그아웃 후 로그인 화면이 "로그인 권한이 없어요" 안내(본문에 로그아웃 사실)(`sessionEnded = 'notAllowed'`) |
| 400 `DEVICE_REQUIRED` / `DEVICE_INVALID` | 토스트 (앱 버그 성격) |
| 400 `DEVICE_INSECURE` (ENFORCE 모드에서만, 아이디·비밀번호보다 먼저 검사) | 보안 위험 기기 화면 `/insecure-device` (비밀번호 실패로 세지 않음, 아래 "기기 무결성") |
| 401 `OTP_INVALID` + `data.remainingAttempts` | 코드 필드 아래 "N번 더 틀리면 다시 로그인" |
| 401 `OTP_EXPIRED` | 인라인 + 다시 받기 즉시 활성화 |
| 401 `CHALLENGE_EXPIRED` | 토스트 + 로그인 화면으로 (토큰 만료: 처음부터) |
| 400 `TOTP_NOT_ENROLLED` | 인라인 "관리자에게 문의" |
| 400 `OTP_CHANNEL_INVALID` (이전 서버의 429 `OTP_RESEND_TOO_SOON`도 받으면 인라인, 현재 서버는 보내지 않음) | 인라인 |
| 400 `OTP_SEND_LIMIT_EXCEEDED` (챌린지당 5회 초과, `data` 없음) | 토스트 + 인증 시트 닫기 (`CHALLENGE_EXPIRED`와 같음: 처음부터 로그인) |
| 401 `UNAUTHORIZED` | 일반 세션 만료(`SESSION_EXPIRED`)로 취급 |
| 401 `TOKEN_EXPIRED` | 절대 수명(12시간) 만료 안내 (아래 "단일 세션") |
| 400 `BAD_REQUEST`, 500 `INTERNAL_ERROR`, 모르는 `code` | `UNKNOWN`(토스트) |

## HTTP status 체계 (2026-11-22 서버 확정)

| status | `code` | 비고 |
| --- | --- | --- |
| 200 | (envelope 없음) 로그인 단계 API는 본문 `step`: `SUCCESS`, `MFA_REQUIRED`, `PASSWORD_CHANGE_REQUIRED` | 성공. `step`으로 다음 단계를 고른다(2026-11-23 `code`에서 변경) |
| 400 | 입력·업무 오류 전부: `BAD_REQUEST`, `OTP_CHANNEL_INVALID`, `CURRENT_PASSWORD_INVALID`, `PASSWORD_POLICY_VIOLATION`, `PUSH_TOKEN_INVALID`, `DEVICE_REQUIRED`/`DEVICE_INVALID`, `ACCOUNT_LOCKED`, `ACCOUNT_SUSPENDED`, `UNSUPPORTED_LOGIN_TYPE`, `LOGIN_NOT_ALLOWED`, `DEVICE_NOT_VERIFIED`, `DEVICE_NOT_FOUND`, `OTP_SEND_LIMIT_EXCEEDED`, `TOTP_NOT_ENROLLED`, `PASSWORD_REUSED` | 이전 423/403/429/409/404에서 400으로 옮겨진 코드는 `code`·`message`·`data`가 그대로다 |
| 401 | `UNAUTHORIZED`, `TOKEN_EXPIRED`, `SESSION_EXPIRED`, `SESSION_REPLACED`, `INVALID_CREDENTIALS`, `CHALLENGE_EXPIRED`, `OTP_INVALID`, `OTP_EXPIRED` | 토큰을 실은 요청의 401만 로그아웃 |
| 403 | `UPDATE_REQUIRED`(이전 426), `FORBIDDEN` | **항상 `code`로 구분**: `UPDATE_REQUIRED`만 필수 업데이트 화면, `FORBIDDEN`(로그인했지만 권한 없음, 앞으로의 홈 API)은 일반 오류(`toast` 종류)이며 로그아웃하지 않는다. 토큰 없음·만료·무효는 계속 401 |
| 503 | `MAINTENANCE`, `SESSION_STORE_UNAVAILABLE` | `code`로 구분 |
| 500 | `INTERNAL_ERROR` | `UNKNOWN` |
| 404/405/406/413/415 | Spring 프로토콜 오류 | 그대로(envelope 없으면 `UNKNOWN`) |

envelope가 없는 응답(프록시·CDN·WAF HTML 등)은 503만 `MAINTENANCE`로 보고 나머지(403 포함)는 `UNKNOWN`이다. 필수 업데이트는 envelope `code`가 `UPDATE_REQUIRED`일 때만 띄운다.

## 앱이 지키는 것

- 200이면 본문 `step`으로 다음 단계, 4xx/5xx는 1차 status·2차 `code`로 오류 분기. `message`는 분기에 쓰지 않는다.
- 로그인 완료는 본문 `accessToken`이 있는 200 `step: SUCCESS`뿐이다.
- 비밀번호는 `login` 호출에만 쓰고 바로 버린다 (mutation 변수 `gcTime: 0`, 호출 후 `reset()`). 이후 단계는 `challengeToken`만 쓴다.
- `challengeToken`은 메모리 전용 모듈 변수(`login/model/challenge-vault.ts`)에만 두고, 성공/취소/로그아웃/새 로그인/5분 경과 시 폐기한다. 디스크, SecureStore, React 상태, 쿼리 캐시, 로그에 두지 않는다.
- 취소(인증 시트 닫힘)·로그아웃·새 로그인으로 폐기하면 그 challenge로 보낸 `otp/send`·`otp/verify`를 중단하고, 이미 온 응답도 버린다(토큰 미적용, 로그인 미완료, 오류 미표시). 서버가 그 사이 검증을 처리했다면 발급된 세션은 앱이 쓰지 않은 채 남는다(다음 로그인이 대체). 기기 비밀키는 서버가 기기를 등록한 사실이므로 토큰 적용 전에 저장될 수 있다.
- `accessToken`이 없는 200 `SUCCESS`는 계약 위반(`INVALID_RESPONSE`)이라 로그인으로 치지 않는다.
- 사용자 타입은 `0, 1, 2, 3, 4, 5, 9`만 받는다. 아니면 `INVALID_RESPONSE`. 서버는 그 밖의 계정(10, null 등)을 400 `LOGIN_NOT_ALLOWED`로 막아 `SUCCESS`에는 이 값만 보낸다(정의 `docs/architecture/user-types.md`).

## 주의 (서버 쪽 결정에 대한 앱 의견)

- **계정 존재 여부 노출:** `INVALID_CREDENTIALS`의 `data.remainingAttempts`가 존재하는 아이디에만 오고 없는 아이디는 `data`가 없다. 화면에 횟수를 보여주면 공격자가 아이디 존재 여부를 구분할 수 있어서 앱은 로그인 실패에서 횟수를 쓰지 않는다. (OTP 단계는 이미 계정이 확인된 뒤라 횟수를 보여준다.)
- **영구 잠금:** 해제는 관리자가 한다. 정책은 서버/사용자 결정이므로 앱은 그대로 따른다.

## 미구현 / 결정 필요

- **푸시 토큰 발급 조건.** `getExpoPushTokenAsync`에는 EAS `projectId`(`eas init`으로 `app.config.ts`의 `extra.eas.projectId`), Android는 Firebase(`google-services.json`), iOS는 Apple 푸시 자격 증명(유료 개발자 계정)이 필요하다. 지금은 없어서 **허용 시 임시 랜덤 토큰을 보낸다**(`device-push.ts`의 `placeholderPushToken`, 실제 발급이 가능해지면 제거) (`expo-notifications`는 네이티브 모듈이라 prebuild + 재빌드 후부터 동작한다).
- `loginType 0`의 TOTP 등록 API는 서버에 아직 없다 (`TOTP_NOT_ENROLLED` 안내만 한다).

## 환경

- iOS 시뮬레이터: `http://localhost:8080` 그대로 (Info.plist의 `NSAllowsLocalNetworking`, **Debug 빌드에만** 남는다. Release 빌드는 `plugins/withReleaseAts.js`가 지우고 `env.ts`가 `https://`만 허용한다. `docs/architecture/api-conventions.md` 8절).
- Android 에뮬레이터: 개발 빌드에서 `localhost`를 `10.0.2.2`로 바꿔 요청한다 (`shared/config/env.ts`). 실기기는 `EXPO_PUBLIC_API_BASE_URL`에 PC의 LAN IP를 쓴다. 평문 HTTP는 개발 빌드에서만 가정한다.
- `.env.development`는 `EXPO_PUBLIC_API_MOCK=0`이라 서버가 떠 있어야 로그인된다. 서버 없이 화면만 보려면 `EXPO_PUBLIC_API_MOCK=1` (mock 시나리오는 `auth-api.mock.ts` 주석 / `login-ui.md`).
- `.env` 값을 바꾸면 Metro를 다시 시작해야 반영된다 (`npx expo start --clear`).
- 서버가 비밀번호를 평문으로 저장·비교한다고 안내받았다. 로컬 전용이라면 괜찮지만 그 외에는 해시 저장이 필요하다.

## 보안 변경 (2026-11, 서버 확정)

- **로그인 실패 통일:** 없는 아이디·틀린 비밀번호·삭제 계정 모두 401 `INVALID_CREDENTIALS`, `data` 없음(`remainingAttempts` 제거). ~~400 `ACCOUNT_LOCKED`는 비밀번호가 맞았을 때만.~~ (2026-11-29 변경: 잠긴 계정은 비밀번호와 무관하게 항상 400 `ACCOUNT_LOCKED`, 잠기는 5번째 시도도 400) `OTP_INVALID`·`CURRENT_PASSWORD_INVALID`의 `remainingAttempts`는 유지.
- **기기 비밀키 `deviceSecret`:** OTP 검증 또는 `password/temp`로 기기를 등록한 200 `step: SUCCESS`의 `deviceSecret`(43자)이 **한 번만** 온다. 앱은 `expo-secure-store`(`device.secret`, THIS_DEVICE_ONLY)에 보관하고 로그인 `device.deviceSecret`(≤128자)와 `POST /api/devices/me`(필수)에 보낸다(`features/auth/session/model/device-secret.ts`). OTP 생략 조건은 메시지형 + `deviceId` 일치 + `deviceSecret` 일치. 기존 등록 기기는 비밀키가 없어 업데이트 후 첫 로그인에 OTP를 한 번 거친다.
- **다른 계정 소유 기기:** `step: MFA_REQUIRED` `{ deviceState: "CHANGED", deviceRegisteredToOtherAccount: true }`. 그 계정 아이디는 마스킹해도 주지 않는다(2026-12-10 변경, 서버 96fb6d4. 이전 2026-11-22에는 `registeredUserIdMasked`로 줬다). 기기 변경 시트의 "현재 등록된 아이디" 값은 "다른 계정". 본인의 다른 기기면(`CHANGED`) 본인 아이디 마스킹만 오고 `deviceRegisteredToOtherAccount`는 없다. `NONE`/`MATCH`는 두 필드 모두 없다. 마스킹 규칙: 6자 이상 앞 3자 + (길이−5)개 `*` + 끝 2자(`mer*****01`), 4~5자 첫 1자 + `*` + 끝 1자, 3자 이하 첫 1자 + `*`. 앱은 `registeredUserIdMasked`를 쓰지 않는다(2026-12-27: 입력한 아이디와 같은 값이라 두 줄로 보이면 헷갈렸다).
- **비밀번호 90일 만료:** 200 `step: PASSWORD_CHANGE_REQUIRED` `{ userId, challengeToken, reason: "TEMP_PASSWORD" | "PASSWORD_EXPIRED" }`(둘 다면 TEMP_PASSWORD). 흐름은 `password/temp`로 같고 문구만 다르다.
- **`POST /api/devices/me`:** `{ deviceSecret, expoPushToken? }` 또는 `{ deviceSecret, pushEnabled: false }`(위 4번). 400 `DEVICE_NOT_VERIFIED`(비밀키 불일치), 400(누락), 400 `DEVICE_NOT_FOUND`, 400 `PUSH_TOKEN_INVALID`. 앱은 비밀키가 없으면 호출하지 않는다.
- **길이 상한(400 `BAD_REQUEST` + fieldErrors):** userId 30, password 64, otp 10, challengeToken 2048, channel 10, deviceId 64, platform 10, 기기 문자열 100, expoPushToken 255, deviceSecret 128. 앱은 로그인 입력란에 30/64 `maxLength`.
- **재전송:** 같은 채널 대기(쿨다운)는 없다(2026-11 삭제, 429 `OTP_RESEND_TOO_SOON` 더는 안 보냄). 같은 채널이든 다른 채널이든 한도 안의 모든 발송은 즉시 새 코드를 보낸다(이전 코드 무효). 예: 카카오톡 → 문자 → 다시 카카오톡도 바로 발송. `otp/send` 200의 `resendAfterSeconds`는 코드 입력 화면 "N초 후 다시 받기" 링크의 UI 타이머일 뿐 서버가 강제하지 않는다. 발송 한도는 **챌린지당 모든 채널 합쳐 5회뿐**이다: 6번째 요청은 400 `OTP_SEND_LIMIT_EXCEEDED`(`data` 없음, `retryAfterSeconds` 없음). 앱은 토스트를 띄우고 인증 시트를 닫아 처음부터 로그인하게 한다(대기 시간 안내 없음). 사용자당 시간당 한도는 없어졌다(2026-11). `otp/send` 200은 선택 필드 `remainingSends`(남은 발송 횟수)를 줄 수 있다. 앱은 받아 두기만 하고 화면에 쓰지 않는다.


## 단일 세션 (2026-11)

계정당 세션은 하나다. 보호 API(`/api/home/summary`, `/api/notices/popup`, `/api/devices/me`, `/api/users/me/password`)가 아래를 줄 수 있다.

| 응답 | 의미 | 앱 동작 |
| --- | --- | --- |
| 401 `SESSION_REPLACED` | 다른 로그인(다른 기기 또는 새 로그인)이 이 토큰을 무효화 | 토큰 폐기, 쿼리 캐시 삭제, 로그인 화면에서 "다른 기기에서 로그인했어요" 안내 (`sessionEnded = 'replaced'`) |
| 401 `SESSION_EXPIRED` | 15분 동안 API 호출 없음, 또는 세션 삭제 | 같은 정리 후 유휴 만료 안내 (`'expired'`, `SESSION_IDLE_MINUTES = 15`) |
| 401 `TOKEN_EXPIRED` | 서명·aud·typ는 유효하고 `exp`(절대 수명 12시간)만 지남 (2026-12-20) | 같은 정리 후 "로그인한 지 12시간이 지나 자동으로 로그아웃됐어요" 안내 (`'maxLifetime'`, `SESSION_MAX_HOURS = 12`) |
| 401 `UNAUTHORIZED` | 토큰 없음/그 외 유효하지 않음(앱 코드 `SESSION_EXPIRED`로 매핑) | `'expired'`와 같은 안내 |
| 503 `SESSION_STORE_UNAVAILABLE` | 서버 세션 저장소 장애 | **로그아웃하지 않는다.** 토큰 유지, 쿼리는 5xx 규칙으로 재시도, 최종 실패 시 토스트("잠시 후 다시 시도해 주세요", 전역 `QueryCache.onError`), mutation은 `presentationOf` = `toast`. envelope가 있으므로 점검(`MAINTENANCE`)으로 처리하지 않는다(envelope 없는 503만 점검) |

- 401 판단은 `shared/api/client.ts`가 토큰을 실은 같은 세션 요청에만 하며, 응답 `code`를 `notifyUnauthorized(code)`로 넘겨 `session-store`가 이유를 고른다.
- `POST /api/users/me/password` 성공은 200 **`{ accessToken }`(새 토큰)**이다. 서버가 세션을 새 토큰으로 교체하므로 이전 토큰은 401 `SESSION_REPLACED`가 된다. 기기 등록·`deviceSecret`은 그대로다. 앱은 **다시 로그인시키지 않는다**: `changePassword`가 응답 수락 뒤 `apiTokenJson`의 `adoptIssuedToken`으로 메모리 토큰을 교체하고, 앱은 "비밀번호를 바꿨어요" 성공 토스트를 띄운 뒤 설정으로 돌아간다(설정 > 비밀번호 변경만 이 API를 쓴다. 로그인 직후 강제 변경 화면은 없다). 임시비밀번호 변경(`POST /api/auth/password/temp`)은 그대로 로그인까지 완료한다.
- `POST /api/users/me/password` 실패 중 계정 상태 오류(2026-11-29 서버 추가). 서버 권고대로 셋 다 **즉시 로컬 로그아웃 + 로그인 쪽 안내**:
  - 400 `ACCOUNT_LOCKED`(`data: { userIdMasked, lockedAt }`): 이 요청의 5번째 틀린 현재 비밀번호로 잠김. 서버는 세션을 **이미 삭제**했다. 앱: 로그아웃(안내 없음) → 스택 [로그인, `/account-locked`].
  - 400 `ACCOUNT_SUSPENDED`: 세션은 남아 있지만 계속 쓸 수 없다. 앱: 로그아웃 → [로그인, `/account-suspended`].
  - 400 `LOGIN_NOT_ALLOWED`: 세션은 남아 있지만 계속 쓸 수 없다. 앱: `signOutLocally('notAllowed')` → 로그인 화면이 폼 대신 "로그인 권한이 없어요" 안내(본문에 로그아웃 사실)(고객센터 버튼 + [로그인 화면으로]).
- 비밀번호 정책: 8~20자, 영문(A-Z/a-z)·숫자(0-9)·특수문자(공백 없는 출력 가능 ASCII 기호 ``!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~``) 모두 포함, 그 외 문자(한글, 공백, 이모지, 전각)는 불가 → 400 `PASSWORD_POLICY_VIOLATION` `violations: ["CHARSET"]`. 아이디 포함 금지, 최근 비밀번호 재사용 금지는 서버만 판단한다. 앱의 규칙 목록 "영문·숫자·특수문자 모두 포함" 줄은 허용 밖 글자가 있으면 실패로 바뀌고 문구가 "영문·숫자·특수문자만 쓸 수 있어요 (공백·한글·이모지 불가)"로 바뀐다(`password-rules.ts`).

## 점검 · 버전 차단 (2026-11-22)

**요청 헤더 (모든 요청, `shared/api/client.ts`):** `X-App-Version: <설치 버전>`(`expo-application` `nativeApplicationVersion`, 엄격한 `major.minor.patch`)과 `X-App-Platform: IOS|ANDROID`(`process.env.EXPO_OS`)를 **항상 함께** 보낸다. 버전을 그 형식으로 읽지 못하면(일부 개발 환경의 `null`) **둘 다 보내지 않는다**: 서버는 한쪽만 있거나 형식이 틀리면 400 `BAD_REQUEST`.

| 응답 | `data` (모두 zod 검증, 잘못된 필드만 버림) | 앱 동작 |
| --- | --- | --- |
| 503 `MAINTENANCE` | `{ startedAt?, endsAt? }` (ISO-8601 + 오프셋, 예 `2026-01-01T01:00:00+09:00`. 서버 점검 테이블 `app_maintenance(fr_dt, to_dt, use_flg)`에서 `use_flg = 1`이고 `fr_dt ≤ 현재 < to_dt`인 행이 있으면 점검. 미리 등록(0) 후 1로 켜는 방식, 변경은 10초 안에 반영) | 점검 화면(`/maintenance`, 파라미터 이름 동일). 시작·종료 예정 시각만 앱 언어로 포맷해 표시(없는 값은 그 행을 숨김). 점검 사유·영향 범위·`message`는 받지도 보여주지도 않는다(제목·설명은 앱 i18n) |
| 403 `UPDATE_REQUIRED` | `{ minAppVersion }` (`latestAppVersion`은 삭제: 새 버전이 있으면 항상 필수라 최소 버전이 곧 최신 버전. 서버는 이력 테이블 `app_version`(platform, version, force_dt, use_flg, memo)으로 관리하며 `force_dt`(이 시각부터 필수)가 지나면 그 버전이 필수가 된다. 스토어 URL은 서버가 주지 않고 앱 상수(Android 패키지명, iOS App Store id)) | 필수 업데이트 화면(`/update-required`): "지금 x → 최신 y" 카드(y = `minAppVersion`, 없으면 현재 버전만), 스토어에서 돌아오면 `minAppVersion`과 비교해 통과하면 화면을 닫음 |

- 둘 다 해당하면 서버가 **503 `MAINTENANCE`를 우선**한다.
- 같은 503이라도 `code`로 구분한다: `MAINTENANCE`는 점검 화면, `SESSION_STORE_UNAVAILABLE`은 토스트·재시도(위 단일 세션 표). envelope가 없는 503(프록시 HTML 등)은 점검으로 본다. 403은 envelope `code`가 `UPDATE_REQUIRED`일 때만 필수 업데이트이고, envelope 없는 403(WAF 등)은 `UNKNOWN`이다.
- 로그인 전(login/otp 등 인증 mutation, `useErrorPresenter`)과 로그인 후(쿼리 최종 실패, `QueryCache.onError`) 모두 같은 화면으로 보낸다(`shared/api/blocking-error-route.ts`). 점검과 4xx는 자동 재시도하지 않는다.
- 상태만 확인하는 API(점검/버전)는 두지 않는다: 화면을 벗어날 때는 다음 요청이 다시 판단한다. [로그인 화면으로]는 종료 시각과 무관하게 항상 로그인 화면으로 간다(기기 시각은 믿을 수 없다). 점검이 계속되면 다음 요청이 503 `MAINTENANCE`로 다시 점검 화면을 띄운다.

## 기기 무결성 (2026-11-29, 1단계: 구조만, 서버 AUDIT 모드)

**API**
- `POST /api/auth/integrity/nonce` (Bearer 없음, 일반 `X-App-*` 헤더) `{ deviceId }` → 200 `{ nonce, expiresInSeconds: 300 }`. `nonce`는 43자 base64url, **1회용이고 이 기기에 묶인다**. `deviceId`는 로그인 `device.deviceId`와 같아야 한다. 빈 `deviceId`는 400 `BAD_REQUEST`(`data.fieldErrors`). 앱: `features/auth/session/api/integrity-api.ts` `requestIntegrityNonce`(zod 검증, 형식 base64url·64자 이하).
- 로그인 `device.integrity` = `{ token, nonce, keyId? }`(선택, `keyId`는 iOS App Attest용). 보내면 `token`·`nonce`는 필수(없으면 400). 길이 상한: `token` 16384, `nonce` 64, `keyId` 256. 재사용한 nonce나 다른 기기의 nonce는 실패(FAILED)로 기록된다.
- 400 `DEVICE_INSECURE`: ENFORCE 모드에서만, 아이디·비밀번호 검사 전에 온다. 지금(AUDIT)은 결과를 기록만 한다.

**앱 동작 (`features/auth/session/model/device-integrity.ts`)**
- provider 인터페이스 `getIntegrity(nonce) => Promise<{ token, keyId? } | null>`. **1단계는 두 플랫폼 모두 provider가 없다**(네이티브 증명 미구현).
- **provider가 없으면 nonce도 요청하지 않는다**: 쓰지 않을 nonce 때문에 매 로그인에 왕복 하나(최대 타임아웃만큼 지연)를 더하지 않기 위해서다. nonce API 함수와 스키마는 구현돼 있어 2단계는 provider만 넣으면 된다.
- provider가 있으면 로그인 시도마다(재시도 포함) `getDeviceInfo()`가 새 nonce를 받아 provider에 넘기고, 결과를 `device.integrity`로 붙인다.
- **최선 노력**: nonce 요청 실패, provider 예외·`null`, 5초 예산 초과, 길이 상한 초과면 `integrity`를 통째로 생략하고 로그인을 진행한다. 오류를 화면에 보여주지 않는다. ENFORCE가 켜진 뒤 생략·실패를 어떻게 처리할지는 서버가 정한다.
- 개발 mock(`EXPO_PUBLIC_API_MOCK=1`)에서는 수집하지 않는다(mock `insecure` 시나리오로 차단 화면 확인).
- `DEVICE_INSECURE`는 기존 경로 그대로: `presentationOf` → `insecure` → `routeBlockingError`가 메모리 표시 값(`holdBlockingPayload`, 데이터 없음)을 채우고 `/insecure-device`를 띄운다. `useErrorPresenter`가 차단 오류로 처리해 `onInline`을 부르지 않으므로 비밀번호 칸을 지우지 않고 비밀번호 실패로 세지 않는다.
- token·nonce는 로그에 남기지 않는다.

**2단계 (서버 main f6d5b7b, 앱 구현 2026-12-13)**
- nonce: 위와 같다(기기에 묶인 1회용, 300초).
- Android 준비(앱 시작 때 한 번): `prepareIntegrityTokenProviderAsync(cloudProjectNumber)`. 프로젝트 번호(`EXPO_PUBLIC_PLAY_CLOUD_PROJECT_NUMBER`)가 없으면 Android는 아무것도 보내지 않는다.
- Android(로그인마다): nonce → `requestHash` = base64url(SHA-256(nonce UTF-8 바이트)), 패딩 없이 정확히 43자(예: nonce `abc` → `ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0`) → Play Integrity **standard** `requestIntegrityCheckAsync(requestHash)` → `device.integrity = { token, nonce: 원래 nonce }`(keyId 없음).
- iOS 키 등록(키마다 한 번): `generateKey()` → keyId, nonce → `attestKey(keyId, clientDataHash = SHA-256(nonce UTF-8))` → `POST /api/auth/integrity/attest { deviceId, keyId, nonce, attestation(base64, base64url도 허용, ≤16384) }` → 200 `{ attested: true|false }`(`false` = 서버 꺼짐·설정 없음·AUDIT 실패, 로그인은 평소대로). ENFORCE에서 실패는 400 `DEVICE_INSECURE`.
- iOS 로그인(매번): 새 nonce → `generateAssertion(keyId, SHA-256(nonce UTF-8))` → `device.integrity = { token: base64(assertion), nonce, keyId }`.
- 400 `DEVICE_ATTESTATION_REQUIRED`(모르는 keyId) → 키를 다시 증명하고 새 nonce로 로그인 한 번 재시도. 503 `INTEGRITY_CHECK_UNAVAILABLE`(Google 장애 + 서버 BLOCK 설정) → 일반 서버 오류 UI. 400 `DEVICE_INSECURE` → 보안 위험 기기 화면.
- 상세(구현, 필요한 설정, 한계): `docs/architecture/device-binding.md` "기기 무결성".
- 에뮬레이터·시뮬레이터는 실패하거나 지원되지 않는다: 개발 서버는 AUDIT로 유지한다.

