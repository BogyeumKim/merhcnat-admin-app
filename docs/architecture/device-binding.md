# 기기 바인딩 / 추가 인증 설계 (클라이언트 관점)

서버 계약, DDL(MySQL), 규약은 `docs/backend-contract/`. 백엔드는 아직 없고 코드는 계약 확정 후 작성한다.

## 확정된 요구사항 (사용자)

- 유저 테이블의 OTP 타입: **`0` = TOTP(Google OTP), `1` = 그 외(문자/메일/카카오톡)**. 값은 관리자가 계정을 만들 때 발급되어 이미 저장돼 있다. 앱에는 회원가입이 없다.
- **TOTP(0):** 로그인할 때마다 OTP를 입력하고 서버가 바로 검증한다. 코드를 DB에 저장하지 않는다.
- **그 외(1):** **최초 1회만** 인증(기기 등록)한다. 이후 같은 기기의 로그인은 OTP 없이 ID/비밀번호만. 로그인 화면에서 **문자/메일/카카오톡 중 인증 수단을 사용자가 선택**한다. 서버가 랜덤 코드를 만들어 DB(새 테이블)에 저장하고 유저 테이블에 등록된 메일/전화/카카오로 발송, 사용자가 입력하면 서버가 DB로 검증한다.
- 기기가 바뀌면 "다른 기기에서 로그인했다"는 안내와 함께 인증하고, 통과하면 서버가 기기 정보를 교체한다.
- 한 기기에는 **한 userId만** (1:1). 다른 ID로 로그인하면 인증 후 기존 바인딩을 덮어쓴다 (아래 참고).
- 기기 정보(기기 값, push token 등)는 새 테이블에 저장한다. PK는 `userId`. DB는 MySQL.
- 기기 키쌍은 이번에 구현하지 않는다. 루팅·탈옥은 앱 시작 시 클라이언트 검사로 막는다(아래 "시작 시 루팅·탈옥 검사", 2026-11-29).

## 재설치 = 새 기기 (2026-11 사용자 결정)

**재설치는 iOS/Android 모두 새 기기로 취급하고 다시 인증한다.** 결제 앱이므로 "앱을 지웠다 깔면 처음부터"가 더 안전하고 설명하기 쉽다. 그 외(1) 사용자는 재설치 후 한 번 더 인증하는 비용을 감수한다. (2026-10의 "재설치를 같은 기기로 알아본다" 결정을 대체한다.)

| 플랫폼 | 앱 삭제 시 기기 값(`device.id`, `device.secret`) | 앱의 처리 |
| --- | --- | --- |
| Android | SharedPreferences + Keystore 키가 함께 지워진다(백업 규칙도 SecureStore 제외) | 추가 처리 없이 재인증 |
| iOS | Keychain 항목이 **앱 삭제 후에도 남는다**(문서화되지 않은 동작이라 보장도 안 됨) | 설치 후 첫 실행에 지운다(아래) |

**구현 (`features/auth/session/model/fresh-install.ts`)**
- 설치 표식을 앱 삭제 때 함께 지워지는 `shared/lib/storage`(kv-store, `STORAGE_KEYS.installMarker`)에 둔다.
- 표식이 없으면(설치 후 첫 실행) SecureStore의 `device.id`, `device.secret`, 레거시 `login.savedUserId`를 지우고 표식을 쓴다. 앱 시작 시(`src/app/_layout.tsx`) 호출하고, `getDeviceInfo()`·`loadDeviceSecret()`·`saveDeviceSecret()`도 같은 promise를 기다린다(동시 호출 경쟁 방지, 실패는 캐시하지 않음).
- 삭제가 실패하면 표식을 쓰지 않고 다음 접근에서 다시 시도하며, 로그인은 막지 않는다(남은 값이 쓰여도 서버가 판단한다).
- iOS IDFV는 쓰지 않는다. `androidId`는 서버가 제거해서 보내지 않는다.

**서버가 기준이다**: 앱이 보내는 `deviceId`/`deviceSecret`이 없거나 맞지 않으면 "기기 변경"과 같은 경로(안내 + 인증)로 처리한다.

**클라이언트가 보내는 신호**
- `deviceId`: 앱이 처음 만든 랜덤 UUID(v4). `expo-secure-store`에 저장, iOS는 `keychainAccessible: WHEN_UNLOCKED_THIS_DEVICE_ONLY`(백업 복원으로 다른 기기에 따라가지 않음).
- `androidId`: 서버가 제거해서 더는 보내지 않는다.
- 서버 판정: `deviceId` 일치 → 같은 기기.
- 위조 위험: 보안 벤더 글은 식별자 바인딩이 위조에 약하다고 한다. 그래서 등록 때 서버가 주는 `deviceSecret`을 함께 보낸다. 루팅된 기기에서의 추출은 막지 못한다 (이번에 구현하지 않는 항목).
- **스토어 정책:** 기기 식별자는 Google Play/Apple의 개인정보·사용자 데이터 정책과 앱 개인정보 고지 요건이 있을 수 있다. 이 세션에서는 확인하지 못했다. 출시 전에 확인한다.
- 식별자 값은 로그/커밋/문서/예시에 남기지 않는다.

## 한 기기 = 한 userId (1:1) 정책

조사 결과(보안 벤더/은행 공지): 일부 은행은 계정당 한 기기만 허용하고(필리핀 RCBC Pulz는 2026-01부터 단일 기기), 새 기기는 기존 기기에서 승인하게 한다. **한 기기에서 여러 사용자가 로그인하는 경우를 다룬 자료는 찾지 못했다.** 일반적으로 바인딩은 기기와 계정에 묶이므로 다른 사용자가 오면 다시 바인딩해야 한다.

설계:
- DB: `user_device`의 PK는 `user_id`, `device_id`에 UNIQUE → 1:1.
- 사용자 B가 인증을 통과하고 기기를 등록하면, 그 기기가 사용자 A에게 묶여 있었을 경우 **A의 바인딩은 삭제**된다. A는 다음 로그인에서 새 기기로 취급되어 인증을 다시 한다. 이력(`user_device_history`)에 남긴다.
- 앱: 세션은 메모리에 하나뿐이므로 B가 로그인하면 A의 토큰은 사라진다 (앱은 영속 저장하지 않음). 서버에서 이미 발급된 A의 토큰은 만료(약 10분)까지 유효하며, 즉시 폐기가 필요하면 서버가 별도 처리한다.
- UX: 기기가 다른 사용자에게 묶여 있으면 "이 기기에서 다른 계정으로 로그인했습니다. 기기를 변경합니다" 안내. 여러 계정을 번갈아 쓰는 사용자는 전환할 때마다 인증이 필요하다 (비용 인지 필요).

## 로그인 흐름

```
앱                                           서버
 │ POST /v1/auth/login                         │
 │ { userId, password, device }  ─────────────▶│ 1. 비밀번호/허용 타입/점검 확인
 │                                             │ 2. 기기 상태: NONE | MATCH | CHANGED
 │                                             │
 │ [OTP 타입 1 + MATCH]  ◀── 200 { status: AUTHENTICATED, ... } + 토큰(응답 헤더)   ← OTP 없이 끝
 │                                             │
 │ [그 외] ◀── 200 { status: CHALLENGE_REQUIRED, challengeId, deviceState, methods }
 │   TOTP:  methods = [TOTP]  (MATCH여도 항상)
 │   타입 1: methods = [SMS, EMAIL, KAKAO]  (사용 가능한 수단만, 목적지는 마스킹)
 │
 │ [CHANGED/NONE] 안내 + 확인 ("기기를 변경하시겠습니까?")
 │ [타입 1] 사용자가 수단 선택 → POST /v1/auth/challenges/{id}/send { method }
 │                                             │ 서버가 랜덤 코드 생성 → 해시 저장 → 유저 테이블의 목적지로 발송
 │ 코드 입력                                     │
 │ POST /v1/auth/challenges/{id}/verify        │ 3. TOTP: 비밀키로 계산 / 그 외: DB 조회
 │ { code, confirmDevice } ───────────────────▶│ 4. 통과 시 기기 등록·교체 + 이력, JWT 발급
 │ 200 + 토큰(응답 헤더) ◀──────────────────────│
```

- `login`은 **두 가지 결과를 같은 200으로 구분**한다 (`status`로). OTP 타입 1 + MATCH면 바로 인증 완료, 그 외에는 챌린지다. 둘 다 오류가 아니라서 200이고, 오류는 problem+json(`api-conventions.md`).
- 챌린지는 사용자·기기에 묶인다. 다른 시도에서 받은 코드는 통과하지 않는다.
- **발송 목적지는 서버가 유저 테이블에서 꺼낸다.** 앱은 수단(`SMS|EMAIL|KAKAO`)만 고르고 번호/주소를 보내지 않는다. 화면에 보이는 목적지는 서버가 마스킹해서 준다.
- 앱은 "인증됨"을 판단하지 않는다. 서버만 판단한다. 인증 단계에서 요청을 자동 재시도하지 않는다.
- 입력 화면: 숫자 키패드, SMS 자동 입력(`textContentType="oneTimeCode"`, Android `autoComplete="sms-otp"`), 재전송 버튼(`resendAfterSeconds` UI 타이머, 서버의 같은 채널 대기는 없음), 입력값 로그 금지.

## 앱 구현 위치 (예정)

`features/auth/`: 하위 영역 `login/`(로그인·인증 시트 api, mutations, 화면: 로그인, 인증 수단 선택, 코드 입력, 기기 변경 확인), `session/`(`device-info`·`device-secret`·`fresh-install`, `UserType`, 세션), `shared/`(인증번호 입력 부품, 응답 스키마). 각 영역 안은 `api/`·`mutations/`·`screens/`·`model/` 계층.

## 푸시 (Expo Push Service 권장)

**권장: Expo Push Service.** 조사 결과 (벤더 블로그 여러 곳이 같은 내용, 수치는 Expo 공식 문서로 확인):
- Expo 앱에서는 Expo Push Service가 기본 선택으로 소개된다. FCM/APNs를 감싸서 Android/iOS를 같은 토큰 형식·같은 API로 다룬다. 직접 FCM/APNs는 Expo가 노출하지 않는 플랫폼 기능이 필요하거나 이미 FCM 파이프라인이 있을 때 선택한다.
- 서버(Spring Boot)는 `https://exp.host/--/api/v2/push/send` HTTP API를 호출하면 된다. 언어 제약은 없고, Expo가 직접 관리하는 SDK는 Node.js뿐이다 (Java 등 커뮤니티 SDK 있음).
- 공식 문서 기준: 요청당 최대 100개, 프로젝트당 초당 600건, 티켓은 "Expo 서버가 받았다"일 뿐 사용자가 받았다는 뜻이 아니며 영수증은 약 15분 후 조회/24시간 후 삭제, `DeviceNotRegistered`는 해당 토큰 발송을 중단, 페이로드 4096바이트 초과는 `MessageTooBig`. **액세스 토큰**(EAS 대시보드에서 활성화)을 켜면 무단 발송을 막을 수 있다.
- 요구사항: `projectId`(EAS 프로젝트)와 FCM(Android)/APNs(iOS) 자격 증명을 EAS에 등록. **EAS development build를 쓰지 않아도** 푸시를 위해 EAS 프로젝트와 자격 증명은 필요하다. 개발 빌드(Expo Go 아님)가 필요하고 로컬 prebuild 빌드가 이에 해당한다.
- 단점: Expo 토큰은 FCM/APNs 토큰이 아니라서 나중에 Expo를 떠나면 토큰을 다시 받아야 한다. 메시지가 Expo 서버를 거친다 (Expo가 내용을 어떻게 다루는지는 이번에 확인하지 못했다). 금융 앱이므로 **푸시 본문에 민감 정보(금액, 가맹점명, 개인정보)를 넣지 않고** 일반 문구만 보내 앱이 열린 뒤 조회한다 (자료의 "OS가 보여줄 것만 보내라"는 조언과도 맞는다).
- 푸시 토큰은 실행 중에도 바뀔 수 있다(`addPushTokenListener`). 로그인과 변경 시 서버에 갱신하고, Android 13+는 토큰을 받기 전에 알림 채널을 먼저 만든다.
- 푸시 토큰은 식별자이므로 로그/커밋/문서에 남기지 않는다.
- 서버의 실제 발송은 아직 TODO다. 앱 쪽 채널·탭 이동은 아래 계약(2026-12-20 사용자 결정, 서버 검토 반영)으로 구현돼 있다.

### 푸시 계약 (2026-12-20)

- **Android 채널 `channelId`** = 서버 알림함 분류(`category`)와 같은 4개. 앱 시작 때와 언어를 바꿀 때마다 만들고 이름을 맞춘다(`shared/lib/notification-channels.ts`, i18n `notificationChannels.*`). iOS는 채널이 없다.

  | id | 이름(ko / en) | 중요도 |
  | --- | --- | --- |
  | `payment` | 결제 알림 / Payments | DEFAULT |
  | `settlement` | 정산 알림 / Settlement | DEFAULT |
  | `notice` | 공지·안내 / Notices | DEFAULT |
  | `security` | 보안 알림 / Security | HIGH (새 기기 로그인, 잠김 등) |

  이전 빌드의 단일 채널 `default`는 시작 때 지운다(`deleteNotificationChannelAsync`). `channelId` 없이 온 FCM 푸시는 `notice`로 간다(`expo-notifications` 플러그인 `defaultChannel`). 만든 채널의 중요도는 앱이 바꿀 수 없다(사용자 몫, 이름·설명만 갱신).
- **`data`** = `{ notificationId?: string, path?: string }`. 이 두 키 말고는 읽지 않고, 개인정보·거래 번호·금액을 싣지 않는다.
  - `path`: 앱 경로 하나. 웹 탭 `nav.open`과 같은 검사(`features/web-tabs/model/web-paths.ts`의 `webTabOf`: 스킴·`//`·`\`·`#`·공백·점 세그먼트·512자 초과 거부)를 통과하고, 푸시 허용 목록일 때만 연다(`pushPathOf`). 허용 목록: `/menu/notifications`(알림함), `/menu/notices`(공지 목록), `/menu/notices/<id>`(공지 상세, id는 영문·숫자·`_`·`-` 64자 이하). 쿼리는 받지 않는다. 거래·정산 건 푸시는 거래 번호 없이 알림함을 가리키고, 웹 알림함이 대상을 찾아 읽음 처리한다. 알림 항목 경로(예: `/menu/notifications/<id>`)는 웹에 없어 허용하지 않는다(웹 세션과 합의 후 추가).
  - `notificationId`: 형식만 검사한다(영문·숫자·`_`·`-` 64자 이하, 웹 항목 id 규칙과 같음). 형식이 틀리면 payload 전체를 버린다. 앱은 읽음 API를 부르지 않는다.
  - 없거나 잘못된 값: 아무것도 열지 않는다(평소 시작 = 로그인 뒤 홈).
- **탭 처리**(`features/web-tabs/hooks/use-push-tap-navigation.ts`, 루트 내비게이터에서 마운트): Expo Router 문서 방식대로 콜드 스타트는 `getLastNotificationResponse()`, 실행 중에는 `addNotificationResponseReceivedListener`. 처리한 응답은 `clearLastNotificationResponse()`로 지워 다시 처리하지 않는다. 로그인 전이면(콜드 스타트는 항상, 토큰이 메모리 전용) 검사한 경로를 메모리에만 두고 로그인이 끝나면 `openWebTab`으로 연다. 로그아웃하면 버린다. 딥링크 필터(`core/navigation/native-intent.ts`)와는 별개다.
- **알림 아이콘(Android)**: `assets/images/notification-icon.png`(96×96, 흰 Korpay 심볼 + 투명 배경, 알파만 사용, 상태 표시줄 아이콘 안전 영역에 맞춰 8px 여백), 강조색 `#ff003a`(`app.config.ts` `expo-notifications` 플러그인 `icon`·`color`). `korpay-symbol.svg`의 두 path를 한 흰 path로 합쳐 래스터화(경계선 이음매 방지). iOS는 항상 앱 아이콘을 쓴다.
- 알림 권한 프롬프트는 로그인 완료 때만(`device-push.ts`, 위 계약 그대로). 채널은 프롬프트 전에 반드시 만든다.

## 기기 무결성 (2026-11-29)

계약·오류 처리 상세: `docs/backend-contract/app-migration-server-login.md` "기기 무결성".

| 단계 | 서버 | 앱 |
| --- | --- | --- |
| 1단계 (지금) | AUDIT: `device.integrity`를 기록만 함. nonce API 제공 | 구조만: `session/model/device-integrity.ts`(provider 인터페이스, provider 없음), `session/api/integrity-api.ts`(nonce 요청). provider가 없어 nonce도 요청하지 않고 `integrity`를 보내지 않는다 |
| 2단계 (2026-12-13, 서버 main f6d5b7b) | Play Integrity(standard)·App Attest 검증, iOS 키 등록 `POST /api/auth/integrity/attest`. 로컬 8080은 AUDIT(설정이 없으면 `UNVERIFIED`로 기록만). 운영은 ENFORCE로 전환 가능 | **구현됨**. 두 플랫폼 모두 `@expo/app-integrity`(Expo 공식 SDK 58). Android: Play Integrity standard request. 앱 시작 때 `prepareIntegrityTokenProviderAsync(Cloud 프로젝트 번호)`를 한 번(`use-startup-gate` → `prepareDeviceIntegrity`, 실패는 캐시하지 않고 로그인 때 다시), 로그인마다 새 nonce → `requestHash` = base64url(SHA-256(nonce UTF-8)), 패딩 없이 43자(`expo-crypto`) → `requestIntegrityCheckAsync(requestHash)` → `{ token, nonce: 원래 nonce }`. `ERR_APP_INTEGRITY_PROVIDER_INVALID`(제공자 만료, Google 문서의 처리)면 다시 준비해 한 번 더 요청. 프로젝트 번호 `EXPO_PUBLIC_PLAY_CLOUD_PROJECT_NUMBER`가 비어 있으면 Android는 provider가 없어 nonce도 요청하지 않고 `integrity`를 보내지 않는다(서버 기록 `MISSING`). iOS: App Attest. 키는 설치마다 하나(`generateKey` → 새 nonce → `attestKey(keyId, SHA-256(nonce))` → `attest` 등록, `attested: true`일 때만 키 ID를 kv-store `integrity.appAttestKeyId`에 저장), 로그인마다 새 nonce로 `generateAssertion` → `{ token: assertion(base64), nonce, keyId }`. `DEVICE_ATTESTATION_REQUIRED`(서버가 키를 모름)면 키를 버리고 로그인을 한 번 재시도(`use-login`, 재시도의 `device`가 새 키를 등록하고 새 nonce를 받는다). 검사: `__tests__/integrity.test.ts` |

- 로그인 시도마다 새 nonce(1회용, 이 `deviceId`에 묶임). 실패·시간 초과·길이 초과는 필드 생략(최선 노력)이며 로그인을 막지 않는다. 막을지는 서버가 `DEVICE_INSECURE`로 정한다 → 보안 위험 기기 화면.
- 2단계에 필요한 것(사용자 제공, `docs/pending-decisions.md` #3): **Android** Google Cloud 프로젝트(Play Integrity API 사용 설정) + Play Console 앱 연결 + 서버 복호화용 서비스 계정(서버 환경 변수), 서버 설정의 패키지명 `com.korpay.mms`와 앱 서명 인증서 SHA-256. 앱의 `EXPO_PUBLIC_PLAY_CLOUD_PROJECT_NUMBER`는 **필수**(standard request 준비에 필요): Play Console → 앱 무결성에 연결한 Google Cloud 프로젝트의 숫자 "프로젝트 번호"(공개 값, 프로젝트 ID 아님). **iOS** Apple Team ID·bundle id `com.mmsmobile`(서버 설정), App ID에 App Attest capability. 앱 entitlement `com.apple.developer.devicecheck.appattest-environment`는 `app.config.ts` `ios.entitlements`에 `development`(Xcode 기본값)로 둔다: Apple 문서상 TestFlight·App Store 배포는 이 값을 무시하고 production을 쓰므로 서버는 두 환경(AAGUID `appattestdevelop`·`appattest`)을 구분해 받는다. 운영 DB 테이블 `device_attest_key`. 네이티브 모듈이라 prebuild 재빌드가 필요하다.
- **mock 모드**(`__DEV__ && EXPO_PUBLIC_API_MOCK=1`): provider를 만들지 않는다. Google·Apple 호출도, nonce 요청도 없다.
- **최선 노력·실패 처리**: nonce 요청 실패, 증명 실패, 5초 예산 초과, 길이 초과면 `integrity`를 생략하고 로그인을 진행한다. iOS 키 등록은 예산이 지나도 끊지 않아 다음 로그인이 저장된 키를 쓴다. 서버가 `attested: false`(검증 꺼짐·설정 없음·AUDIT 실패)를 주면 키를 저장하지 않고 이번 로그인은 생략한다(받아들이지 않은 키로 assertion을 보내면 `DEVICE_ATTESTATION_REQUIRED`가 반복된다). 이 동안은 로그인마다 새 키를 만든다(알려진 한계, 서버 검증을 켜면 한 번).
- **에뮬레이터·시뮬레이터**: iOS 시뮬레이터는 `isSupported === false`라 아무것도 보내지 않는다. Play 서비스 없는 Android 에뮬레이터는 준비·요청 오류(`ERR_APP_INTEGRITY_API_NOT_AVAILABLE` 등)로 생략한다. Play 스토어 이미지 에뮬레이터·사이드로드 개발 빌드는 토큰은 오지만 판정이 기기 무결성 없음·`UNRECOGNIZED_VERSION`이다.
- **서버 오류**: 400 `DEVICE_INSECURE`(ENFORCE에서 증명 실패·누락) → 보안 위험 기기 화면. 400 `DEVICE_ATTESTATION_REQUIRED` → 위 재시도. 503 `INTEGRITY_CHECK_UNAVAILABLE`(Google 장애 + 서버 BLOCK 설정) → 앱이 모르는 코드라 `UNKNOWN`으로 낮춰 일반 서버 오류 안내(토스트)를 보인다. 서버 AUDIT은 생략·실패를 기록만 하고 로그인을 계속한다: **개발·스테이징 서버는 AUDIT 유지**.
- **ENFORCE 전환 전 필수 업데이트**: 이 버전보다 옛 앱은 `integrity`를 보내지 않는다. 운영을 ENFORCE로 올리기 전에 최소 버전(필수 업데이트)을 이 버전 이상으로 먼저 올린다.
- **Play Integrity standard request를 쓰는 이유**: Google이 앱 요청 보호에 권장하는 방식(classic은 드문 고가치 작업용, 지연·할당량 부담)이고 Expo 공식 `@expo/app-integrity`가 그대로 제공한다. 서버 계약(main f6d5b7b)도 standard(`requestHash`)로 바꿨다. 이전의 classic 로컬 모듈 `modules/play-integrity`는 삭제했다(2026-12-13).
- **5초 예산**: 준비가 끝난 뒤 standard 요청은 수백 ms지만, 앱 시작 직후 로그인이면 진행 중인 준비(수 초)를 기다리고 iOS 첫 로그인은 키 등록(Apple + 서버 왕복)을 포함해 상한을 유지한다.

## 시작 시 루팅·탈옥 검사 (클라이언트, 2026-11-29)

앱을 열면 네이티브 스플래시를 유지한 채 기기를 검사하고, 위험 기기면 로그인 화면 대신 **보안 위험 기기 화면**(서버 `DEVICE_INSECURE`와 같은 화면)을 띄운다. 서버 무결성(위 2단계)을 **대체하지 않고 보완**한다: 클라이언트 검사는 흔한 루팅·탈옥을 서버 왕복 없이 바로 막고, 숨긴 루팅·변조된 앱은 서버 증명이 잡는다.

| 구분 | 내용 |
| --- | --- |
| 구현 | 로컬 Expo 모듈 `modules/device-security`(Kotlin·Swift, `getCompromiseSignalsAsync()` → 신호 이름 목록). 정책 `features/app-status/model/device-security.ts`(`checkDeviceSecurity`, 실행마다 1회, 결과 저장 안 함). 시작 연결 `core/navigation/use-startup-gate.ts`(검사 → 위험이면 시작 경로가 `/sign-in`으로 정해진 뒤 `showBlockingScreen(insecureDeviceRoute())` → 다음 프레임에 `SplashScreen.hideAsync()`). 첫 경로 `/`는 로그인 후 그룹이라 Expo Router가 이어서 로그인 화면으로 보내는데, 그 전에 `push`하면 로그인 화면이 차단 화면 위에 쌓였다(Galaxy Fold 확인). 로그인 화면이 1초 안에 정해지지 않으면 그대로 띄운다 |
| Android 차단 신호 | `su` 바이너리(알려진 경로(2026-12-20 `/system_ext/bin`·`/system/bin/.ext` 추가, RootBeer·jail-monkey 목록 기준) + `PATH`), Magisk·KernelSU·APatch·SuperSU 파일, 루팅 관리 앱 패키지(모듈 매니페스트 `<queries>`, `QUERY_ALL_PACKAGES` 안 씀), `Build.TAGS`의 `test-keys`, `/proc/self/mounts`의 Magisk·KernelSU 흔적, 쓰기 가능하게 마운트된 시스템 파티션 |
| iOS 차단 신호 (실기기만) | Cydia·Sileo·Zebra·Filza·루트리스 `/var/jb` 등 경로, 샌드박스 밖 쓰기 성공, 주입된 후킹 라이브러리(Substrate·libhooker·ElleKit·Frida 등, dyld 이미지 목록), 탈옥 앱 URL 스킴(`app.config.ts` `LSApplicationQueriesSchemes`에 선언) |
| **허용** | 개발자 옵션(`DEVELOPMENT_SETTINGS_ENABLED`는 읽지 않는다), iOS 개발자 모드. USB 디버깅은 2026-12-20부터 아래 절에서 따로 막는다 |
| 에뮬레이터·시뮬레이터 | 개발 빌드는 허용(에뮬레이터 이미지의 `su`·`test-keys` 신호는 로그만). **릴리스 빌드는 차단**(`expo-device` `isDevice === false`): 자동화·후킹 도구의 주 환경이고 실사용자가 쓸 이유가 없다. iOS 시뮬레이터는 릴리스 배포 대상이 아니다 |
| 실패 처리 | 모듈이 없는 옛 빌드·네이티브 오류·1.5초 초과는 `unknown` → 막지 않고 진행(서버가 판단). 앱 시작이 검사 때문에 멈추지 않는다 |
| 개발 확인 | `EXPO_PUBLIC_FORCE_INSECURE=1`(개발 빌드만, `shared/config/env.ts`) → 검사 없이 위험 판정 |

- 화면 이동은 서버 차단 오류와 같은 함수(`core/navigation/route-blocking-error.ts` `showBlockingScreen`)를 쓴다: 표시 값은 메모리(`holdBlockingPayload`), 로그인 화면 위에 `push`, 뒤로가기는 앱 종료, 스와이프 없음.
- **한계(클라이언트 검사는 우회 가능)**: Magisk DenyList·Zygisk·Shamiko는 이 앱 프로세스에서 마운트·파일·패키지를 숨기고, Magisk "앱 숨기기"는 관리 앱을 무작위 이름으로 다시 설치한다. iOS는 Shadow·xCon 같은 트윅이 파일·dyld·URL 조회 자체를 후킹한다. Frida로 네이티브 함수 반환값을 바꾸거나 앱을 다시 패키징하면 검사를 건너뛸 수 있다. 그래서 **차단 결정의 최종 기준은 서버**다: 2단계의 Play Integrity(`MEETS_DEVICE_INTEGRITY`·앱 인식·설치 출처)와 App Attest(정품 앱·정품 기기 키)는 기기 밖(Google/Apple)에서 서명되어 앱 안에서 위조할 수 없고, 서버가 `DEVICE_INSECURE`로 같은 화면을 띄운다.

## USB·무선 디버깅 차단 (Android 릴리스, 2026-12-20)

USB 디버깅(ADB)이 켜져 있으면 PC에서 앱을 디버깅·후킹(Frida 서버 설치 등)하기 쉬워 **릴리스 빌드에서 막는다**. 개발자 옵션 자체는 막지 않는다(사용자 결정). 국내 은행·증권 앱 다수가 같은 방식이다(예: 토스증권 탭도 USB 디버깅이 켜져 있으면 막는다, `docs/ui-references/toss.md`): 디버깅이 켜져 있는 동안 막고, 개발자 옵션으로 안내한 뒤 끄고 돌아오면 이어서 쓴다.

| 구분 | 내용 |
| --- | --- |
| 신호 | `Settings.Global.ADB_ENABLED == 1` 또는 무선 디버깅 `adb_wifi_enabled == 1`(Android 11+, AOSP `Settings.Global.ADB_WIFI_ENABLED`는 `@hide`라 키 문자열로 읽음). 권한 불필요, 설정 값 두 개 읽기. 네이티브 `isUsbDebuggingEnabled()`(동기, `modules/device-security`) |
| 릴리스만 | 판단은 한 곳 `features/app-status/model/device-security.ts` `isUsbDebuggingBlocked()`: `__DEV__`면 항상 `false`(디버깅으로 개발하므로). 함수가 없는 네이티브(iOS, 이전 빌드)·오류도 `false` |
| 검사 시점 | 시작 시 루팅 검사와 함께(`core/navigation/use-startup-gate.ts`, 루팅이 먼저) + 포그라운드 복귀마다(같은 훅의 `AppState` 구독). 실행 중에 켜도 다음 복귀 때 막힌다 |
| 화면 | `/usb-debugging`(`features/app-status/screens/usb-debugging-screen.tsx`): 보안 위험 기기와 같은 차단 셸·`showBlockingScreen(usbDebuggingRoute())`·메모리 표시 값·뒤로가기 앱 종료, 문구는 따로("USB 디버깅이 켜져 있어요"). [개발자 옵션 열기] = `Linking.sendIntent('android.settings.APPLICATION_DEVELOPMENT_SETTINGS')`(실패 시 토스트) |
| 풀림 | 화면이 떠 있는 동안 포그라운드 복귀 때 다시 읽어 꺼졌으면 `router.back()`(아래 화면이 없으면 `/sign-in`), 필수 업데이트 화면의 복귀 확인과 같은 방식 |
| iOS | 해당 없음(같은 설정이 없다). 변경 없음 |
| 확인 | `npm test` `__tests__/device-security.test.ts`(릴리스 차단·개발 허용·함수 없음/오류 허용) |

## 이번에 하지 않는 것

하드웨어 키 기반 바인딩, 챌린지 서명. (Play Integrity·App Attest는 2026-12-13 구현, 위 2단계.)
