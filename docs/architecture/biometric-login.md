# 생체 인증 로그인 설계 (crypto-bound)

상태: **로그인 흐름 재설계 반영(2026-12-02 사용자 결정): 생체는 비밀번호 다음 단계에서 인증번호(OTP)를 대신한다.** 키 백엔드 `@sbaiahmed1/react-native-biometrics` 1.0.0(2026-12-13 0.17.2에서 올림: 키 생성·서명·LAContext 코드는 그대로, TurboModule 브리지만 바뀜), 서명 형식 JWS ES256(서버 커밋 6d99546·2729139). 로그인 단계(`MFA_REQUIRED`의 `biometric`, `POST /api/auth/biometric/verify`)는 서버 확정 계약(서버 커밋 d042547).
작성: 2026-12-02. 아래 "결정 기록" 이후 본문 중 "앱 실행 시 생체 로그인"(비밀번호 없는 생체 로그인, `/api/auth/biometric/challenge`·`/login`)은 이 재설계로 **대체**됐다.

## 현재 흐름 (2026-12-02 사용자 결정, 아래 본문보다 우선)

- **로그인 버튼은 [로그인] 하나**, 항상 아이디·비밀번호. 별도 "생체 인증으로 로그인" 버튼과 실행 시 자동 프롬프트는 없다.
- 비밀번호가 맞으면 서버는 **항상 `MFA_REQUIRED`**다(등록 기기도 2단계를 거친다, 비밀번호 변경 확인 `PASSWORD_CHANGE_REQUIRED`는 2단계 뒤). `deviceState`는 안내용 정보다.
  - 메시지 코드 계정 + 기기 비밀키 일치 + 이 기기에 생체 등록: 응답에 `biometric: { challengeId, expiresInSeconds: 120, claims: { nonce, aud, azp, purpose: "LOGIN", dih } }`가 함께 온다 → 생체 프롬프트 안에서 JWS 서명 → `POST /api/auth/biometric/verify { challengeToken, challengeId, jws, deviceSecret }`(기기는 challengeToken이 정함) → `SUCCESS`(새 deviceSecret으로 회전: 인증번호 검증과 같이 성공마다 새 값, 서버 2eb8a6c, `completeLogin`이 저장) 또는 `PASSWORD_CHANGE_REQUIRED`.
  - 그 밖의 메시지 코드 계정: **매 로그인 인증번호**. 인증번호 검증은 성공마다 새 deviceSecret을 주고 앱이 저장한다(같은 기기면 서버 생체 등록은 유지).
  - TOTP 계정: 항상 인증번호, 생체 없음.
- 생체 프롬프트의 취소 버튼은 **[인증번호로 받기]**. 취소·인식 실패·OS 잠금·생체 사용 불가·401 `BIOMETRIC_INVALID`면 같은 `challengeToken`으로 기존 인증번호 시트를 연다(otp/send → otp/verify, 먼저 성공한 쪽이 토큰을 소진). 사용자가 고른 취소가 아니면 이유 토스트.
- `BIOMETRIC_INVALID`: 서버는 등록을 유지하고 서명·claims 실패를 5회 잠금에 합산한다. 앱은 키를 지우지 않는다. challengeToken 만료·교체는 otp/verify와 같은 코드(401 `CHALLENGE_EXPIRED` 등), 400 `ACCOUNT_LOCKED`·`ACCOUNT_SUSPENDED`는 기존 화면.
- 키 무효(생체 정보 변경, 프롬프트 단계에서 감지): "재등록 대기"를 **먼저** 기록한 뒤 로컬 키·"등록됨" 표식 삭제(중간에 앱이 끝나도 안내를 잃지 않게), 이유 토스트("기기의 생체 정보가 바뀌어 생체 인증 로그인이 해제됐어요. 인증번호로 로그인해 주세요.") → 인증번호로 로그인 → **재등록 안내 시트**(등록 제안 시트의 변형, 아래 "재등록 안내"). 조용히 재등록하지 않는다(2026-12-03). OS 잠금은 키·deviceSecret을 지우지 않는다.
- 서버는 키가 무효화된 뒤에도 등록을 유지하므로 `MFA_REQUIRED`에 `biometric` 블록이 계속 온다(서버 확인). 이 기기에 키나 기기 비밀키가 없으면 앱은 블록을 **무시하고 안내 없이** 같은 `challengeToken`으로 인증번호를 진행한다(이유 `skipped`). 남은 생체 challenge는 120초 뒤 서버에서 사라진다.
- 비인증 생체 API(`/api/auth/biometric/challenge`·`/login`)는 서버에서 삭제됐고 앱에서도 뺐다. 등록 API는 그대로다.
- 로그인 뒤 등록 제안 시트([등록하기]/[나중에]/[다시 보지 않기], 기기 저장)는 그대로다. 로그인 완료 응답 `biometricEnrolled`로 로컬 키를 맞추되, 로컬 키가 없거나 재등록 대기면 서버 값이 `true`여도 앱 판단(재등록 안내)을 우선한다.
- 등록에 성공하면 시트가 바로 닫히지 않고 확인 표시와 "생체 인증을 등록했어요"를 900ms 보인 뒤 닫힌다(`ENROLLED_HOLD_MS`, 버튼은 그동안 비활성, 화면을 떠나면 타이머 정리, 2026-12-23). 토스트·등록 동작은 그대로다.
- 설정 > 보안은 토글 대신 **탐색 행**("생체 인증 로그인", 오른쪽 값 '사용 중'/'사용 안 함')이고, 누르면 `/settings/biometric` 화면이다(iOS 설정의 Face ID 하위 화면 패턴, 아래 "설정 화면").

### 재등록 안내 (2026-12-03 사용자 요청, 실무 조사 결론)

- 키 무효화 뒤 인증번호 로그인이 성공하면 등록 제안 시트의 재등록 변형을 띄운다: 제목 "생체 정보가 바뀌었어요", 본문은 다른 사람의 지문·얼굴이 추가됐을 수 있으니 본인이 등록한 것인지 확인하라는 안내, 버튼 [다시 등록하기]/[나중에]([다시 보지 않기] 없음).
- [다시 등록하기]: 등록 제안의 [등록하기]와 같은 `enrollBiometric()`. 서버(`POST /api/users/me/biometric`)가 기존 공개키를 덮어쓰므로 DELETE를 먼저 부르지 않는다. 인증번호 로그인이 새로 발급한 deviceSecret을 `completeLogin`이 이미 저장했으므로 새 값이 간다(이전 값이면 400 `DEVICE_NOT_FOUND`, 서버 확인).
- [나중에]·스와이프로 닫음·프롬프트 실패(잠김·사용 불가·실패, 시트를 닫음): **서버 등록 해제(`DELETE /api/users/me/biometric`) 후 로컬 표식을 지워 '사용 안 함'으로 맞춘다**(`finishBiometricOffer(true)` → `disableBiometric`). 표식만 지우고 서버 등록을 두면 로그인마다 `biometric` 블록이 오고 다음 상태 맞추기가 일반 등록 제안을 다시 띄워 어긋난다. 서버를 먼저 지우고 성공했을 때만 로컬을 지우므로, 해제가 실패하면 재등록 대기가 남아 다음 로그인에 같은 안내가 다시 뜬다(서버·로컬이 어긋난 채 굳지 않는다).
- 등록 중 프롬프트를 취소하거나 서버·네트워크 오류가 나면 시트를 그대로 두어 다시 고르게 한다. 이때 끄지 않으며, 그 뒤 [나중에]·스와이프로 닫으면 위와 같이 끈다. 등록 실패로 만든 새 키는 바로 지운다(서버에는 이전 공개키가 해제 전까지 남지만 대응하는 개인키는 이미 무효).
- 로그아웃으로 시트가 사라지면 해제를 보내지 않는다(시트가 정해진 로그인 세션 세대와 다르면 무시). 재등록 대기는 남아 다음 로그인에 다시 안내한다.
- 재등록 대기인데 지금 생체를 쓸 수 없으면(지문·얼굴을 모두 지움, OS 잠금) 안내할 수 없으므로 같은 방법으로 끈다(`reconcileBiometric`).
- 설정 화면의 "기기의 생체 정보가 바뀌어 해제됐어요" 문구: 따로 기록을 두지 않는다(단순한 쪽). 끈 뒤에는 일반 '사용 안 함'이고, 재등록 대기 표식이 남은 동안(안내 전·해제 실패)만 상태 줄이 그 문구다.
- 근거: OWASP MASTG-BEST-0037("guide the user to re-authenticate to create a new key"), MASWE-0022(생체 등록 변경 뒤 키를 계속 쓰지 않음), 국내 은행 앱 관행(생체 정보가 바뀌면 생체 로그인을 자동으로 끄고 사용자가 다시 켠다). 이전 설계(대화상자 없이 조용히 재등록)는 새로 추가된 다른 사람의 생체로 키를 다시 만들 수 있어 바꿨다.

### 설정 화면 (`/settings/biometric`, 2026-12-03)

- 모든 계정에서 같은 모양(UI 통일): 토글("생체 인증 로그인"), 상태 줄, 짧은 설명. 켤 수 없으면 토글을 비활성화하고 이유를 보여 준다: TOTP 계정 "Google OTP로 로그인하는 계정은 생체 인증 로그인을 쓸 수 없어요", 생체 미등록 "이 기기에 등록된 지문·얼굴이 없어요…", OS 잠금 "생체 인증이 잠겨 있어요…". 켜져 있으면 이유와 상관없이 끌 수 있다.
- 켜기: 등록 제안의 [등록하기]와 같다("다시 보지 않기"를 고른 사용자도 여기서 켠다). 로그인 300초 안이면 재인증 없이, 지나면 인증번호 본인 확인(step-up, 아래 "등록 전 본인 확인") 뒤 등록한다. 상태가 `reenroll`이면 바로 등록하지 않고 재등록 안내 시트와 같은 경고 대화상자("생체 정보가 바뀌었어요", 다른 사람의 지문·얼굴이 추가됐을 수 있음)를 먼저 보이고 확인했을 때만 등록한다(레드팀 M-1). 상태 줄도 같은 경고다. 순서는 경고 → 본인 확인(필요할 때) → 생체 프롬프트. 끄기: **확인 대화상자**(서버 DELETE가 따르므로) → `disableBiometric`. 재인증은 요구하지 않는다.
- 등록·해제가 진행 중이면(백그라운드 해제 포함) 토글을 막는다(상태 `busy`).
- **진입점은 네이티브 설정 > 보안 행 하나다**(2026-12-03 사용자 결정). 웹 전체메뉴에는 생체 행을 두지 않고 브리지로 상태·화면 열기를 주고받지 않는다.
- 라우트 파일 `src/app/settings/biometric.tsx`(re-export), 화면 `features/auth/biometric/screens/biometric-settings-screen.tsx`, 동작 `biometric/hooks/use-biometric-settings.ts`(설정 행 `useBiometricSettingsRow` 포함). 웹에서 여는 경로는 없다.

### 상태 하나 (`biometric/model/biometric-status.ts`, 2026-12-03)

- 설정 행·설정 화면이 같은 메모리 store 하나를 읽는다(화면마다 계산하지 않는다, 웹에는 보내지 않음). 값: `on`(이 계정 주인 표식 + "등록됨" + 키) · `off`(대상, 생체 사용 가능, 미등록) · `reenroll`(재등록 대기 표식) · `unavailable`(TOTP 또는 기기에서 생체를 쓸 수 없음). 켤 수 없는 이유(`blocker`: `notEligible`/`noBiometrics`/`lockedOut`)를 함께 둔다.
- 다른 계정이 남긴 표식·키는 이 계정 상태로 세지 않는다. 로그인 직후에는 상태 맞추기가 끝난 뒤에 처음 계산한다(그 전에 계산하면 이전 계정의 재등록 상태가 잠깐 보일 수 있다).
- 갱신: 로그인 완료(상태 맞추기 뒤), 등록·해제(`enrollBiometric`·`disableBiometric`가 끝날 때), 설정 화면 진입, 앱 포그라운드 복귀(기기 설정에서 지문·얼굴을 바꾸고 돌아온 경우). 로그아웃하면 초기화한다. 값은 로그에 남기지 않는다.
- **한계: 키가 유효한지는 프롬프트 없이 알 수 없다**(0.17.1 소스 확인). `validateKeyIntegrity`는 사용자 인증이 필요한 키에 서명 시험용 생체 프롬프트를 띄운다(Android `BiometricPrompt`, iOS는 domain state가 바뀐 경우만 프롬프트 없이 실패하고 그 외에는 서명 시험). 그래서 `on`은 "표식과 키가 있다"이고, 생체 정보가 바뀐 뒤 다음 로그인 생체 단계 전까지는 `on`으로 남는다. 무효화는 로그인 생체 단계의 서명 결과(`invalidated`)로 처음 안다.
- **iOS `AUTHENTICATION_FAILED` 확인(0.17.1 소스)**: 서명 전에 라이브러리가 키 생성 때 UserDefaults에 저장한 생체 domain state와 지금 값을 비교해 바뀌었으면 프롬프트 없이 `BIOMETRY_CURRENT_SET_CHANGED`(→ `invalidated`)를 준다. 저장된 domain state가 없으면(생성 때 `canEvaluatePolicy` 실패 등) 비교를 건너뛰고 `SecKeyCreateSignature`로 가는데, 무효화된 `.biometryCurrentSet` 키는 이때 `errSecAuthFailed` → `AUTHENTICATION_FAILED`로 끝날 수 있다. 앱은 이를 OS 잠금이 아니면 `failed`로 보고 키를 유지한 채 인증번호로 확인하므로, 그 경우 재등록 안내가 나오지 않고 다음 로그인에도 같은 실패가 반복될 수 있다(실기기 미확인). 정상 생체 불일치와 구분할 수 없어 `invalidated`로 바꾸지 않았다.

### 계정 구분과 직렬화 (레드팀 지적 반영, 2026-12-03)

- **기기당 한 계정이 생체를 쓴다.** 로컬 키·"등록됨"·"재등록 대기"에 주인 계정 표식(`biometric.owner`, SecureStore)을 함께 둔다. 값은 로그인 아이디(서버 응답 `userId` 우선, 없으면 입력값)에 고정 접두사를 붙인 SHA-256 hex다. 아이디 원문을 남기지 않기 위한 것이며, 아이디는 추측 가능한 값이라 해시로 숨기는 정도는 제한적이다. "다시 보지 않기"(kv-store)도 `'1'` 대신 이 해시를 저장해 계정별로 적용된다.
- 로그인 완료 상태 맞추기(`reconcileBiometric`)가 주인을 먼저 본다: 다른 계정 것이면 키·표식·주인을 모두 지운다(이전 계정의 재등록 안내·상태가 보이지 않음). 주인이 없는 이전 버전 흔적은 서버가 이 계정 등록을 인정할 때(`biometricEnrolled`)만 이 계정 것으로 적고 아니면 지운다. 서버도 다른 계정이 기기를 넘겨받아 OTP 로그인을 마치면 이전 계정 행의 생체 컬럼과 deviceSecret을 비운다(서버 세션 확인, `registerDevice` ①).
- 등록은 세션이 대상 계정이고 계정 구분값이 있을 때만 진행한다(심층 방어). 성공하면 주인을 이 계정으로 적는다.
- 키 ID 일치 확인은 아래 "키 ID 일치 확인"(서버 f913f0c).
- `enrollBiometric`·`disableBiometric`·`reconcileBiometric`은 모듈 수준 큐 하나로 직렬화한다(동시에 돌면 해제가 방금 등록한 키를 지우는 식으로 어긋난다). 큐가 도는 동안 상태 `busy`가 설정 토글을 막는다.
- 서명 전 claims 검사: `purpose`가 로그인 단계는 `LOGIN`, 등록은 `ENROLL`이 아니면 프롬프트 없이 서명하지 않는다(로그인은 인증번호로, 등록은 실패). `aud`는 `merchant-api`, `azp`는 `korpay-merchant-app`이어야 한다(서버 main 78128e4, 상수와 검사 `isSignableChallenge`는 `biometric/model/jws.ts` 한 곳, `__tests__/jws.test.ts`). 다르면 용도가 다를 때와 같이 서명하지 않는다.

### 등록 전 본인 확인 step-up (서버 5845f0f, 2026-12-03 사용자 승인)

- 등록 챌린지(`POST /api/users/me/biometric/challenge`)는 로그인 토큰 `iat`로부터 300초가 지났고 step-up 성공 표시도 없으면 400 `STEP_UP_REQUIRED`다. 로그인 직후 제안·재등록 시트는 보통 300초 안이라 바로 등록된다.
- API(모두 Bearer, 오류 모두 400): `POST /api/users/me/step-up`(본문 없음) → `{ channels, expiresInSeconds: 300 }`(`channels`는 로그인 `MFA_REQUIRED.channels`와 같은 형식, 같은 파서) · `POST /api/users/me/step-up/otp/send { channel }` → `{ channel, maskedDestination, expiresInSeconds: 180, resendAfterSeconds }` · `POST /api/users/me/step-up/otp/verify { otp }` → `{ verified: true, expiresInSeconds: 300 }`(이 안에 등록 챌린지를 요청, 성공 표시는 한 번 쓰면 사라짐).
- 오류: `UNSUPPORTED_LOGIN_TYPE`(시작), `STEP_UP_EXPIRED`(처음부터 다시: 앱이 새로 시작해 받을 곳 선택으로), `OTP_CHANNEL_INVALID`, `STEP_UP_SEND_LIMIT_EXCEEDED`("다시 로그인한 뒤 시도해 주세요" 토스트 + 닫기), `STEP_UP_OTP_EXPIRED`(다시 받기), `STEP_UP_OTP_INVALID`(로그인과 같은 문구, 남은 횟수 표시 없음), `ACCOUNT_LOCKED`(로그인과 같은 5회 카운터, 기존 잠김 화면 흐름, 이후 요청은 401 `SESSION_EXPIRED`).
- 흐름: 등록 챌린지 → `STEP_UP_REQUIRED`(`enrollBiometric` 결과 `stepUpRequired`, 키를 만들기 전이라 정리할 것 없음) → step-up 시작 → 받을 곳 선택 → 발송 → 검증 → 등록(챌린지 다시 요청 → 생체 프롬프트). 새 화면을 만들지 않고 로그인 인증번호 시트의 부품(`MethodChoice`, `CodeEntry`, 시트 높이 `useCodeSheetDetents`, 발송 상태 `toSentCode`)을 쓰는 `StepUpFlow`(`step-up/components/step-up-flow.tsx` + `step-up/hooks/use-step-up-flow.ts`)가 그린다. 머리 문구 "생체 인증을 켜려면 본인 확인이 필요해요".
  - 등록 제안·재등록·다른 키 시트: 같은 시트가 본인 확인 화면으로 바뀐다(시트가 그대로라 후속 작업·공지 대기·닫힘 처리가 그대로). 본인 확인 뒤에는 등록이 어떻게 끝나든 닫는다. 취소(X·스와이프)는 [나중에]와 같다(재등록은 서버 해제, 다른 키는 아무것도 지우지 않음).
  - 설정 화면: `/biometric-step-up` 시트(로그인 인증 시트와 같은 옵션)를 연다. 확인되면 그 시트가 바로 등록하고 닫힌다. 취소하면 토글은 꺼진 채로 남는다. 재등록 대기면 경고 → 본인 확인 → 프롬프트 순서.
- 상태: 수단 목록만 메모리 store(`step-up/model/step-up-store.ts`, 시작한 세션 세대 포함)에 두고, 인증번호는 mutation 변수에만 둔다(`gcTime: 0`). 시트가 닫히거나 로그아웃하면 지운다. 확인 결과가 로그아웃 뒤에 오면 등록으로 잇지 않는다(세션 세대 확인). 등록은 기존 직렬화 큐를 그대로 탄다. 인증번호·수신처는 로그에 남기지 않는다.
- 이전 결정 "등록 때 비밀번호 재입력 없음"(2026-12-02)은 그대로다: 300초 안이면 재인증 없이 등록하고, 지나면 비밀번호가 아니라 인증번호로 본인을 확인한다.
- mock(`EXPO_PUBLIC_API_MOCK`): 로그인 토큰을 받고 5분이 지나면 등록 챌린지가 `STEP_UP_REQUIRED`. 코드 000000 정상, 999999 입력 시간 지남, 그 외 오류(5번째 잠김), 발송 5회 한도(`step-up/api/step-up-api.mock.ts`).

### 키 ID 일치 확인 (서버 f913f0c, 2026-12-03)

- 키 ID = 공개키 SPKI DER의 SHA-256 소문자 hex 64자. **앱이 새 공개키에서 직접 계산해**(expo-crypto) 주인 표식과 함께 SecureStore `biometric.keyId`에 저장한다(재설치 삭제 목록 포함, 키를 지울 때 함께 지움). 등록 응답의 `keyId`(전체)가 있으면 같아야 하고, 다르면 등록 실패로 보고 로컬 키를 지운다(레드팀 L-3).
- 등록을 시작할 때 이전 키 ID를 먼저 지우고, 새 키 ID를 저장하지 못하면 "등록됨"을 남기지 않는다(실패, L-4).
- `MFA_REQUIRED.biometric.keyId`(앞 8글자, 블록이 있으면 항상): 서명 전에 로컬 keyId 앞 8글자와 비교해 다르면 서명하지 않고 같은 challengeToken으로 인증번호(안내 없음, `skipped`).
- 로그인 완료 `biometricKeyId`(앞 8글자, 인증번호·생체·임시비밀번호 세 경로, 키가 없으면 생략): 로컬 키·"등록됨"이 있는데 다르면 로컬 키를 지우고 **다른 키 안내 시트**(등록 제안 시트의 변형 `foreignKey`, "이 기기에서 등록하지 않은 생체 인증 키가 있어요", [다시 등록하기]/[나중에])를 띄운다. [나중에]·닫음(스와이프)은 **아무것도 지우지 않는다**(2026-12-06 사용자 결정 B: 다른 기기의 키를 닫기 한 번으로 해제하지 않는다, 서버 DELETE 없음, 표식 유지). [다시 등록하기]는 등록(서버 `POST /api/users/me/biometric`이 기존 공개키를 덮어씀, 본인 확인 규칙 그대로, 경로 변경 없음). 설정에서 켜기도 같은 등록이다. 생체를 지금 쓸 수 없으면 안내 없이 끈다(기존 규칙).
- **"다른 키 대기" 표식(`biometric.foreignKeyPending`, 주인 계정 단위)을 로컬 키를 지우기 전에 먼저 남긴다**(레드팀 M-1): 시트가 떠 있는 동안 앱이 끝나도 경고가 사라지지 않는다. 표식이 있는 동안은 로그인마다 같은 시트를 다시 띄우고("다시 보지 않기"보다 우선), 재등록 성공 때(또는 생체를 쓸 수 없어 자동으로 끌 때 서버 DELETE 성공) 지운다. 서버가 이미 등록을 지웠으면(`biometricEnrolled` false) 표식만 지운다.
- `biometricKeyId`가 없으면(구버전 서버·서버 키 없음) 비교하지 않고 기존 상태 맞추기 규칙을 따른다. 로컬 키 ID가 없는 키(이 기능 전에 등록한 키)는 공개키를 프롬프트 없이 다시 읽어(`getPublicKey`, Android는 읽힘, iOS는 생체에 묶인 키 조회를 Keychain이 거부할 수 있음) 키 ID를 채운 뒤 비교하고, 읽지 못하면 그 키에 한해 '일치'로 본다. 저장소를 읽지 못한 경우는 '알 수 없음'으로 구분해 서명하지 않고(인증번호) 상태 맞추기는 그대로 둔다. 스키마는 모두 선택 필드이고 형식이 어긋나면 값을 버린다.

## 앱 구현 위치

- 키 인터페이스 `features/auth/biometric/model/biometric-key.ts`(`isAvailable`, `createKey` → `{ publicKeySpki }`(SPKI DER base64url), `sign` → `signed`(DER)/`cancelled`/`invalidated`/`lockedOut`/`unavailable`/`failed`, `hasKey`, `deleteKey`). 백엔드는 라이브러리(직접 만든 모듈은 `parked/biometric-key-native` 브랜치). 라이브러리 소스로 확인한 키 속성과 오류 코드 대응은 파일 주석에 있다.
- **라이브러리 iOS 기기 암호 폴백 확인(0.17.1 소스)**: `.deviceOwnerAuthentication`(암호 허용)은 `#if targetEnvironment(simulator)` 블록 안에서만 쓰인다. 시뮬레이터에는 Secure Enclave가 없어 서명 전에 `LAContext.evaluatePolicy`를 직접 띄우는데, 정책을 키 접근 제어에서 `deriveLAPolicy`로 고르며 `CFEqual` 비교가 맞지 않으면 `.deviceOwnerAuthentication`으로 떨어진다(시뮬레이터에서 "암호 입력" 버튼이 보이고 불일치 뒤에도 서명된 원인). 실기기 경로는 `SecKeyCreateSignature` 하나이고, Secure Enclave 키의 접근 제어가 `[.biometryCurrentSet, .privateKeyUsage]`(`allowDeviceCredentials: false` → `.userPresence` 아님)라 OS가 생체만 받는다. 그러므로 **실기기에서는 암호 폴백이 생기지 않는다**(실기기 실측은 아직). 시뮬레이터로는 생체 잠금·생체 전용 강제를 검증할 수 없다.
- 서명: JWS compact ES256. challenge `claims`를 해석 없이 복사하고 `iat`(초)만 더한다(서버 허용 ±300초, 만료는 서버 120초, `exp`·`kid` 넣지 않음). DER 서명 → r‖s 64바이트 base64url(DER 해석은 `@noble/curves` `p256.Signature`). 조립 `biometric/model/jws.ts`(`__tests__/jws.test.ts`).
- 흐름 `biometric/model/biometric-login.ts`(`verifyWithBiometric`, `enrollBiometric`, `disableBiometric`, `reconcileBiometric`), 표식 `biometric/model/biometric-markers.ts`, 상태 `biometric/model/biometric-status.ts`, 로그인 단계 `biometric/mutations/use-biometric-verify.ts` + `login/hooks/use-sign-in.ts`, 로그인 후 제안·재등록 안내 `biometric/model/biometric-follow-up.ts`, 서버 호출 `biometric/api/biometric-api.ts` + `shared/model/schemas.ts`(`biometricChallengeSchema`, `MFA_REQUIRED`의 `biometric`), 제안 시트(재등록 변형 포함) `biometric/screens/biometric-offer-screen.tsx` + `biometric/hooks/use-biometric-offer.ts`, 설정 화면 `biometric/screens/biometric-settings-screen.tsx` + `biometric/hooks/use-biometric-settings.ts`, 등록 전 본인 확인 `step-up/api/step-up-api.ts`(+ mock) · `step-up/mutations/use-step-up.ts` · `step-up/model/step-up-store.ts` · `step-up/hooks/use-step-up-flow.ts` · `step-up/hooks/use-begin-step-up.ts` · `step-up/components/step-up-flow.tsx` · 설정용 시트 `biometric/screens/biometric-step-up-screen.tsx`(`/biometric-step-up`). 개발 mock 계정 `bio`.

## 결정 기록

| 날짜 | 결정 | 출처 |
| --- | --- | --- |
| 2026-12-02 | 등록 제안 대화상자 + "다시 보지 않기"(기기 저장), 등록에 JWT + 세션 jti·기기 바인딩 ENROLL 챌린지 필요 | 사용자 |
| 2026-12-02 | 등록 때 비밀번호 재입력 없음 | 사용자 |
| 2026-12-02 | 등록 중 기기 변경·deviceSecret 재발급이면 조건부 UPDATE 한 문장으로 실패 | 사용자 |
| 2026-12-02 | 챌린지 용도 바인딩, payload에 앱 식별자, 서버가 payload 재구성 | 사용자 |
| 2026-12-02 | 서버 서명 검증 실패(deviceId + deviceSecret 일치 뒤)는 비밀번호 오류와 같은 계정 실패 횟수에 합산, 5회 잠금. 그 전 단계 실패는 카운터 없는 일괄 401(DoS 방지). 앱은 로컬 키 삭제 → 비밀번호 로그인. 근거: NIST SP 800-63B-4 §3.2.2, FIDO/WebAuthn 서버 관행 | **main 세션 제안, 사용자 검토 요청** |
| 2026-12-02 | 생체 로그인 성공 시 비밀번호 실패 횟수 0으로 초기화 | 서버 세션 경유 사용자 결정 |
| 2026-12-02 | 비밀번호 자가 변경은 생체 키 유지 | 서버 세션 경유 사용자 결정 |
| 2026-12-02 | rate limit은 WAF에서만 | 서버 세션 경유 사용자 결정 |
| 2026-12-02 | "5회 생체인식이 틀리면 OTP 인증을 통해 로그인", 생체 실패로 계정을 잠그지 않음 | 사용자 |
| 2026-12-02 | OS 생체 잠금은 deviceSecret만 지우고 생체 키는 유지 → OTP 재로그인 → 다음 실행에 재등록 없이 생체 로그인. 재등록(대화상자 없이 프롬프트 한 번)은 키가 실제로 무효화됐을 때(생체 정보 변경·키 없음·`BIOMETRIC_INVALID`)만. 근거: Android Keystore 문서(키 무효화는 생체 등록 변경·잠금 화면 해제 때만), iOS `.biometryCurrentSet` | **main 세션 제안, 사용자 검토 요청** |
| 2026-12-02 | 저장 위치는 `user_info` 컬럼(안 A) | 사용자(서버 세션 동의) |
| 2026-12-02 | Play Integrity·App Attest는 당분간 AUDIT, ENFORCE 전환 TODO(서버 커밋 f2d86c9) | 사용자, 서버 |
| 2026-12-03 | 키 무효화(생체 정보 변경) 뒤 조용히 재등록하지 않는다. 인증번호 로그인 뒤 재등록 안내 시트([다시 등록하기]/[나중에]), [나중에]는 서버 등록 해제 + 표식 삭제('사용 안 함'). 근거: OWASP MASTG-BEST-0037("guide the user to re-authenticate to create a new key"), MASWE-0022, 은행 관행(생체 변경 시 자동으로 끄고 사용자가 다시 켬). 위 2026-12-02 "재등록(대화상자 없이 프롬프트 한 번)"을 대체 | 사용자 요청, 실무 조사 |
| 2026-12-03 | 설정 > 생체 인증 로그인은 별도 화면(`/settings/biometric`), 설정 목록에는 '사용 중'/'사용 안 함' 탐색 행. 모든 계정에서 보이고 켤 수 없으면 이유 표시. 끌 때 확인 대화상자, 재인증 없음 | 사용자 요청 |
| 2026-12-03 | ~~웹 전체메뉴 행에 생체 상태 표시(`prefs.biometric`), `nav.openNative 'biometric'`~~ → **같은 날 철회**: 생체 인증 진입점은 네이티브 설정 > 보안 행 하나. 근거: 레퍼런스 앱(은행·결제 앱)이 모두 생체 로그인 설정을 앱 설정 안에만 두고 메뉴에 따로 두지 않음, Android 설정 가이드(관련 설정을 한 화면에 모으고 같은 설정을 여러 곳에 두지 않음). 웹 세션도 행을 없앰 | 사용자 결정 |
| 2026-12-03 | 키가 없으면 `MFA_REQUIRED`의 `biometric` 블록을 안내 없이 무시하고 같은 challengeToken으로 인증번호. 재등록은 DELETE 없이 덮어쓰기, 새 deviceSecret 저장 뒤 호출 | 서버 세션 확인 |
| 2026-12-03 | 레드팀 지적 반영: 로컬 키·표식에 주인 계정 해시, 다른 계정 로그인 시 정리(기기당 한 계정), "다시 보지 않기" 계정별, 등록·해제·상태 맞추기 직렬화, 무효화 시 재등록 대기 먼저 기록, 서명 전 `purpose` 검사, 로그아웃 시 재등록 시트 정리가 해제를 보내지 않음, 설정에서 `reenroll` 다시 켤 때 경고 확인 | 보안 레드팀, main 세션 |
| 2026-12-03 | deviceSecret 회전: 생체 verify `SUCCESS`도 새 deviceSecret을 준다(인증번호와 같음). 앱 동작 변화 없음(`completeLogin`이 값이 오면 저장), 문서·주석만 정정. Fold에서 연속 생체 로그인 확인 | 서버 2eb8a6c, main 세션 |
| 2026-12-03 | 생체 등록 step-up: 로그인 토큰 300초 뒤 등록은 인증번호 본인 확인(로그인 인증번호 시트 재사용) 뒤에만. 경고 → step-up → 프롬프트 순서, 취소하면 꺼진 채로 | 사용자 승인, 서버 5845f0f |
| 2026-12-03 | 키 ID 일치 확인: 서명 전 `biometric.keyId`, 로그인 뒤 `biometricKeyId`를 로컬 keyId(등록 응답 저장)와 비교. 다르면 서명하지 않고 인증번호 / 로컬 키 정리 + 다른 키 안내 시트 | 서버 f913f0c, main 세션 |
| 2026-12-03 | 서버 키는 있는데 로컬 키가 없는 경우는 다른 키 안내가 아니라 기존 규칙(일반 등록 제안)을 유지 | main 세션 |
| 2026-12-03 | 2차 레드팀 반영: 다른 키 대기 표식(앱 종료에도 경고 유지), 키 ID 앱 계산·서버 값 대조, 등록 시작 때 이전 키 ID 삭제, step-up 시작 세대를 요청 때 기록·화면 콜백은 호출 옵션으로, 본인 확인 뒤 등록 실패도 시트 닫기 | 보안 레드팀, main 세션 |
| 2026-12-06 | 다른 키 안내의 [나중에]·스와이프는 비파괴: 서버 DELETE를 보내지 않고 표식을 유지(다음 로그인에 다시 안내). 다른 기기 키를 바꾸는 길은 [다시 등록하기]·설정에서 켜기(서버 덮어쓰기)뿐 | 사용자 결정 B |
| 보류 | 키 증명 강제 시점: 기기 무결성과 함께 사용자가 따로 논의 | — |

## 왜 바꾸는가

지금의 `requireBiometric()`(`features/auth/biometric/model/biometric-gate.ts`)는 **event-bound**다. OS 프롬프트 결과를 JS boolean으로 받고 서버는 관여하지 않으므로, 리버스 엔지니어링·후킹(Frida 등)·루팅 기기에서 결과를 `true`로 바꾸면 통과한다. 사용자 요구는 "서버와 통신해서 비밀 값 등 표준 실무 보안을 갖춘 생체 인증"이다.

업계 표준은 **crypto-bound** 생체 인증이다(OWASP MASTG Local Authentication, MASVS-AUTH, FIDO/WebAuthn과 같은 challenge-response 구조).

- 생체로만 풀리는 **하드웨어 개인키**(iOS Secure Enclave, Android Keystore)를 기기 안에서 만든다. 개인키는 밖으로 나오지 않는다.
- 공개키만 서버에 등록한다.
- 로그인마다 서버가 **일회용 챌린지**를 주고, 앱은 생체 인증으로 키를 풀어 서명하며, 서버가 공개키로 검증한다.
- 후킹으로 서명 하나를 가로채도 그 챌린지에만 한 번 쓸 수 있다. 서버 DB가 유출돼도 공개키뿐이라 위조할 수 없다.

### 다른 방식을 쓰지 않는 이유

| 방식 | 판단 |
| --- | --- |
| 지금 게이트(`expo-local-authentication` 결과만) | 서버가 결과를 검증할 수 없다. UI 보호 용도로만 남긴다(아래 "기존 게이트") |
| `expo-secure-store` `requireAuthentication`으로 비밀 값 보관 | 생체 뒤에 **재사용 가능한 bearer 비밀**을 두는 방식이다(SDK 58 문서: iOS `biometryCurrentSet`, Android `setUserAuthenticationRequired`). 꺼낸 값이 JS 메모리로 오므로 한 번 빼면 무기한 재전송된다. 서명 방식은 매번 일회용 서명만 나온다 |
| `react-native-biometrics` | 마지막 배포 3.0.1(2022-09, npm). iOS 키가 Secure Enclave가 아닌 RSA 2048 + `kSecAccessControlBiometryAny`라 생체 정보 변경 시 무효화가 없다(`ios/ReactNativeBiometrics.m`). New Architecture 이전에 멈춤 |
| 로컬 Expo 모듈 | Swift·Kotlin 직접 구현. 구현해 컴파일까지 확인했지만 쓰지 않음(`parked/biometric-key-native` 브랜치) |
| **`@sbaiahmed1/react-native-biometrics` 0.17.1(채택, 2026-12-02 사용자 결정)** | `react-native-biometrics`의 유지되는 후속. Expo config plugin, Secure Enclave EC256 + `.biometryCurrentSet`(`strong`), Android Keystore 매 사용 인증(validity −1) + StrongBox, 서명 프롬프트 인증 수단은 키 속성에서 결정 |

## 대상과 전제

- **대상:** 로그인 유형이 문자·카카오톡·이메일 OTP(로그인 유형 = OTP)이고, 그 인증을 한 번 이상 통과해 서버에 **등록 기기**(`user_info.device_id` + `device_secret_hash`)로 등록된 기기.
- **제외:** TOTP(로그인 유형 = TOTP). TOTP는 매 로그인 코드 검증이 정책이라 생체로 대체하지 않는다.
- 서버에 별도 `device` 테이블은 없다. 기기는 `user_info` 컬럼으로 사용자와 1:1이다.
- 토큰 정책은 그대로다: 생체 로그인도 **매번 서버가 새 토큰을 발급**하고 토큰은 메모리에만 둔다. 저장된 토큰을 생체로 꺼내는 자동 로그인이 아니다.
- 2026-12-02 "생체 인증은 로그인에 쓰지 않는다" 결정은 이 설계로 대체됐다(`docs/decisions.md`).

## 키

| | iOS | Android |
| --- | --- | --- |
| 위치 | Secure Enclave (`kSecAttrTokenIDSecureEnclave`) | Android Keystore (TEE, 가능하면 StrongBox) |
| 알고리즘 | EC P-256, 서명 `ecdsaSignatureMessageX962SHA256` | EC secp256r1, `SHA256withECDSA` |
| 접근 제어 | `.privateKeyUsage` + `.biometryCurrentSet` | `setUserAuthenticationRequired(true)`, API 30+ `setUserAuthenticationParameters(0, AUTH_BIOMETRIC_STRONG)`(그 아래는 validity −1), `setInvalidatedByBiometricEnrollment(true)` |
| 프롬프트 | `LAContext`(재사용 시간 0) | `BiometricPrompt` + `CryptoObject(Signature)`, `BIOMETRIC_STRONG`(Class 3)만 |
| 기기 암호 폴백 | 없음 | 없음 |
| 증명 | 키 자체 증명 없음. App Attest로 "정품 앱이 이 공개키 해시에 서명"을 묶는다 | Key Attestation(`setAttestationChallenge`) 인증서 체인 |

- 공개키는 두 플랫폼 모두 **X.509 SPKI(DER, base64url)** 로 보낸다(iOS의 X9.63 원시 점은 모듈이 SPKI로 감싼다).
- 기기 암호 폴백은 두지 않는다. 폴백은 비밀번호 로그인이다. Class 3 생체가 없는 기기(일부 얼굴 인식 전용 등)는 등록을 제안하지 않는다.

### 키 인터페이스 (`features/auth/biometric/model/biometric-key.ts`, 설계 당시 표)

| 함수 | 반환 |
| --- | --- |
| `isAvailable()` | Class 3 생체·Secure Enclave 사용 가능 여부 |
| `createKey(alias, attestationChallenge)` | `{ publicKeySpki, androidCertChain? }` |
| `sign(alias, payload, promptText)` | DER 서명, 또는 `cancelled` / `invalidated` / `lockedOut` / `unavailable` / `failed` (예외 없음) |
| `hasKey(alias)`, `deleteKey(alias)` | |

`expo-local-authentication`은 기존 UI 게이트 전용으로 남고, 생체 로그인 경로에서는 쓰지 않는다.

## 등록

### UX (2026-12-02 사용자 결정)

- 로그인 성공 직후 다음을 모두 만족하면 **"생체인증을 등록하시겠습니까?"** 대화상자를 띄운다.
  - 로그인 유형이 문자·카카오톡·이메일 OTP(TOTP 아님)
  - 서버 응답 `SessionResult.biometricEnrolled = false`
  - 기기가 Class 3 생체·Secure Enclave를 지원하고 생체가 등록돼 있음
  - 이 기기에서 "다시 보지 않기"를 고르지 않았음
- 버튼: [등록] → 등록 흐름 / [나중에] / **[다시 보지 않기]**. "다시 보지 않기"는 생체를 원하지 않는 사용자를 위한 것으로 **기기에만** 저장한다(kv-store, 민감하지 않은 값). 고른 사용자는 이후 실행에서도 평소대로 로그인하고 대화상자를 다시 보지 않는다. 설정에서 직접 켜는 경로는 남긴다.
- 기기 값과 마찬가지로 재설치하면 이 표식도 지워진다(kv-store는 앱 삭제와 함께 삭제).

### 흐름

```
[로그인 완료: 메모리 accessToken, 로그인 유형 OTP, 등록 기기(deviceSecret 보유)]
앱 ─POST /api/users/me/biometric/challenge {purpose: ENROLL}─────────────▶ 서버
     Redis auth:bio:chal:{challengeId} = {purpose, userId, sessionJti, deviceIdHash, challenge, issuedAt}  TTL 120초
앱 ◀─{challengeId, payload, expiresIn}─
앱: createKey(alias, challenge) → 생체 프롬프트 → payload 서명(소유 증명)
앱 ─POST /api/users/me/biometric {challengeId, publicKey, signature, deviceSecret, attestation?}─▶ 서버
     1) 챌린지 GETDEL, purpose=ENROLL, userId·세션 jti·deviceIdHash가 요청 토큰과 일치
     2) 공개키가 P-256 SPKI인지(아니면 BIOMETRIC_KEY_INVALID), keyId = SHA-256(SPKI)
     3) 서버가 Redis 값으로 payload를 다시 만들어 서명 검증
     4) 증명 검증(모드에 따름, 아래 "기기 무결성·증명")
     5) 조건부 UPDATE 한 문장으로 저장 (아래)
앱 ◀─{enrolled: true}─
```

**등록 엔드포인트는 공격자가 직접 부를 수 없다.** 요청에는 로그인 JWT(현재 세션)가 필요하고, 서버가 발급한 ENROLL 챌린지는 **사용자 + 세션 jti + 기기(deviceIdHash)** 에 묶여 있으며 한 번 쓰면 사라진다. 저장은 `deviceSecret` 해시가 맞아야 반영된다.

저장 문장(서버 제안):

```sql
UPDATE user_info SET bio_key_id = ?, bio_public_key = ?, bio_attestation = ?, bio_registered_at = NOW()
 WHERE user_id = ? AND device_id = ? AND device_secret_hash = ?
   AND <계정의 로그인 유형이 OTP>
-- 0행 → 400 (기기가 바뀌었거나, 등록 중 deviceSecret이 재발급됐거나, TOTP)
```

등록 도중 기기가 바뀌거나 deviceSecret이 다시 발급되면 0행이라 실패한다(사용자 승인). 재등록은 같은 행을 덮어쓴다.

### 비밀번호 재입력 없음 (사용자 결정)

등록 때 비밀번호를 다시 묻지 않는다. 사용자는 방금 비밀번호 + OTP 또는 등록 기기로 로그인했다(서버 권고와 다름, 사용자 결정 우선).
2026-12-03부터 로그인 300초 뒤의 등록은 인증번호 본인 확인(step-up)을 거친다(위 "등록 전 본인 확인").

- **남는 위험:** 액세스 토큰을 훔친 공격자가 그 세션 안에서 챌린지를 받아 자기 키를 등록할 수 있다.
- **이미 있는 완화:** 챌린지가 세션 jti에 묶임(다른 세션·로그아웃 뒤 불가), 조건부 UPDATE가 `deviceSecret` 해시를 요구(공격자는 Keychain/Keystore의 기기 비밀키도 있어야 함), 감사 로그(`BIO_ENROLL`).

## 생체 로그인

```
[앱 실행, 로컬 키 있음 → 로그인 화면에 "생체 인증으로 로그인"]
앱 ─POST /api/auth/biometric/challenge {device, integrity?}──────────────▶ 서버
     등록 여부와 관계없이 항상 챌린지 발급(등록 여부를 드러내지 않음). rate limit은 WAF에서만
     Redis = {purpose: LOGIN, deviceIdHash, challenge, issuedAt}  TTL 120초
앱 ◀─{challengeId, payload, expiresIn}─
앱: sign(alias, payload) → BiometricPrompt / Face ID → 하드웨어 안에서 서명
앱 ─POST /api/auth/biometric/login {challengeId, signature, device, deviceSecret, integrity?}─▶ 서버
     1) integrity.check (지금 AUDIT)
     2) 챌린지 GETDEL, purpose=LOGIN, deviceIdHash 일치
     3) device_id로 사용자 조회
     4) isTrustedDevice(deviceId, deviceSecret)                        ← 2~4 실패: 401 BIOMETRIC_INVALID, 카운터 없음
     5) checkUsable, 로그인 유형 OTP
     6) 계정 카운터 예약(reserve), 이미 잠김이면 400 ACCOUNT_LOCKED
     6-1) 서명 검증(공개키 없음도 실패) → 실패: 401 BIOMETRIC_INVALID, 횟수 유지(5회째 잠금) / 성공: 환불
     7) passwordChangePolicy → PASSWORD_CHANGE_REQUIRED 가능
     8) (선택) bio_key_id 조건 재확인 — 등록 해제와의 경합 대비
     9) LoginCompletion.complete(…, MATCH): 비밀번호 실패 횟수 초기화, 세션 교체(이전 토큰은 SESSION_REPLACED)
앱 ◀─기존 로그인 응답(LoginStep): SUCCESS + accessToken | PASSWORD_CHANGE_REQUIRED─
```

- 응답은 기존 로그인과 같은 `step` 본문이라 앱의 로그인 완료 처리(`apiTokenJson`, `adoptIssuedToken`, 푸시 동기화)를 그대로 쓴다.
- 로그인 실패는 모두 **401 `BIOMETRIC_INVALID`** 하나로 응답한다(등록 여부·기기 일치 여부를 구분하지 않음). 잠김·정지·점검·필수 업데이트·`DEVICE_INSECURE`는 기존 코드와 화면 그대로다. 앱은 등록 상태를 로그인 응답의 `SessionResult.biometricEnrolled`로만 안다.
- `PASSWORD_CHANGE_REQUIRED`가 나와도 안전하다: 임시비밀번호 변경은 현재 비밀번호를 요구한다(서버 확인).
- 한 사용자 한 세션 정책은 그대로다. 생체 로그인도 새 세션을 시작하므로 다른 곳의 토큰은 `SESSION_REPLACED`가 된다.

### 서명 대상(payload)

서버가 Redis 값으로 만들어 내려주고, 검증할 때 **Redis 값으로 다시 만든다**(앱이 보낸 payload를 믿지 않음). 사용자 승인.

```
korpay-bio-v1|<앱 식별자(번들 ID/패키지명)>|<purpose: LOGIN|ENROLL|STEP_UP>|<challenge base64url>|<deviceIdHash>|<issuedAt>
```

용도(purpose)와 앱 식별자가 들어가 있어 등록용 서명을 로그인에 쓰거나 다른 용도로 돌려쓸 수 없다.

## 실패 처리 (2026-12-02, main 세션 제안, 사용자 검토 요청)

두 실패는 성격이 다르다. 지문·얼굴 불일치는 OS 안에서 끝나 서버에 오지 않고, 서버까지 오는 서명 실패는 정상 앱이 만들 수 없는 실패다.

| | OS 생체 잠금(5회 불일치) | 서버 서명 검증 실패 |
| --- | --- | --- |
| 원인 | 젖은 손 등으로 지문·얼굴 인식 실패(정상 사용자) | 위조·변조 요청(정상 앱은 일치하는 생체 없이는 OS가 서명하지 않고, 무효화된 키는 전송 전에 로컬에서 감지) |
| 계정 잠금 | 없음 | 기기 소유 증명 뒤 실패만 계정 실패 횟수에 합산, 5회면 잠금 |
| 생체 키 | **유지** | 삭제 |
| deviceSecret | 삭제 → OTP 재로그인 | 유지 |
| 다음 실행 | 재등록 없이 생체 로그인 | (초기 설계. 현재는 `BIOMETRIC_INVALID`도 키를 유지하고 인증번호로 확인, 위 "현재 흐름") |

### OS 생체 잠금 = OTP 재로그인, 키는 유지

사용자 원문: "손에 물이 묻었거나 하면 지문인식이 잘 안 되어서 5회 틀릴 수 있잖아요. 잠그는 게 아니라 5회 틀리면 다시 로그인하게 하는 거죠. 단 이때는 OTP를 입력받도록." 서버 변경은 없다.

- 해당 오류: `expo-local-authentication`의 `lockout` 계열, iOS biometry lockout, Android 일시·영구 lockout(키 인터페이스 `sign`의 `lockedOut`).
- OS 잠금은 일시적이고 키를 무효화하지 않는다. 키가 무효화되는 것은 생체 등록 변경이나 잠금 화면 해제뿐이다(Android Keystore 문서, iOS `.biometryCurrentSet`).
- 앱은 **저장된 deviceSecret(`device-secret.ts`)만 지우고 생체 키는 그대로 둔 채** 비밀번호 로그인으로 보낸다. 계정 잠금 횟수는 늘지 않는다.
- deviceSecret이 없으면 서버가 등록 기기로 보지 않으므로 로그인은 `MFA_REQUIRED`가 되고 OTP를 거친다. OTP를 통과하면 같은 기기에 새 deviceSecret이 발급되고, 서버는 같은 기기이므로(`registerDevice` same=true) 생체 등록을 유지한다.
- 다음 실행부터 **재등록 없이** 생체 로그인을 다시 제안한다. 이전 흐름(OTP → 다시 등록 요청)의 어색함을 없앤다.
- 생체 잠금을 풀기 위한 기기 PIN·암호 폴백은 생체 로그인에 쓰지 않는다(민감한 앱에 대한 Google 권고). OS 잠금은 사용자가 OS 수준에서 기기 암호로 폰을 잠금 해제하면 풀린다.

### 서버 서명 검증 실패 = 로그인 실패 횟수에 합산

- 근거:
  - NIST SP 800-63B-4 §3.2.2: 검증자는 가입자 계정의 인증 실패 시도를 제한해야 한다(SHALL rate-limit).
  - FIDO/WebAuthn 서버 관행: assertion 실패를 로그인 잠금 횟수에 넣고 성공하면 초기화한다.
- **deviceId + deviceSecret이 등록 기기와 맞은 뒤의 서명 실패**만 같은 계정 카운터(비밀번호 실패 횟수)에 더한다. 구현은 `AccountLockService.verifySecret`(예약 → 비교 → 성공 시 환불)이라 동시 요청도 한도를 넘지 못한다. 5회면 비밀번호 오류와 같이 계정이 잠긴다(400 `ACCOUNT_LOCKED`, 기존 세션 종료, 관리자 해제).
- 그 전 단계의 실패(모르는 기기, deviceSecret 불일치, 만료·사용된 챌린지)는 카운터 없이 일괄 401이다. deviceId만 아는 사람이 남의 계정을 잠글 수 없다(DoS 방지).
- 응답은 어느 경우든 일괄 401 `BIOMETRIC_INVALID`. 앱은 로컬 키를 지우고 비밀번호 로그인으로 보낸다(정상 사용자가 반복해 스스로 잠그는 일 방지).
- 생체 로그인이 성공하면 `LoginCompletion`의 `recordLogin`이 실패 횟수를 0으로 초기화한다(서버 세션 경유 사용자 결정).
- 그 밖의 남용 방어: 일회용·용도 바인딩 챌린지(120초, `GETDEL`), WAF rate limit(서버 애플리케이션에는 따로 두지 않음, 서버 세션 경유 사용자 결정), 감사 로그(`BIO_CHALLENGE`, `BIO_LOGIN`).

## 재등록과 상태 유지

- 상태는 JS 메모리에 두지 않는다. 앱을 종료해도 남는 곳에 둔다.

| 무엇 | 어디 | 비밀 여부 |
| --- | --- | --- |
| 개인키 | Secure Enclave / Android Keystore (앱 종료 후에도 유지) | 비밀, 밖으로 나오지 않음 |
| 공개키, keyId | 서버 `user_info` | 비밀 아님 |
| "등록됨" 표식 + keyId | SecureStore (`THIS_DEVICE_ONLY`) | 비밀 아님. 실행 시 생체 로그인 버튼을 보일지, 이전에 등록한 사용자인지 판단 |
| "재등록 대기" 표식 | SecureStore | 비밀 아님. 키가 실제로 무효화된 경우에만 |

- **재등록이 필요한 경우는 키가 실제로 무효화됐을 때뿐이다:** 생체 정보 변경(`KeyPermanentlyInvalidatedException`, iOS `.biometryCurrentSet` 키 사용 불가), 키 없음, 서버의 `BIOMETRIC_INVALID`. 이때 앱은 키를 지우고 "재등록 대기" 표식을 남긴 뒤 비밀번호 로그인으로 보낸다.
- 인증번호 로그인이 성공하면 **재등록 안내 시트**를 띄운다(위 "재등록 안내", 2026-12-03. 이전의 "대화상자 없이 조용히 재등록"을 대체). [다시 등록하기]가 성공하면 서버 공개키를 덮어쓰고 표식을 지운다. [나중에]·닫음·실패는 서버 등록 해제 + 표식 삭제.
- OS 생체 잠금은 이 경우가 아니다. 키를 지우지 않으므로 재등록도 없다.
- 이 SecureStore 항목들과 키 별칭은 `fresh-install.ts`의 재설치 삭제 목록에 넣는다(재설치 = 새 기기).

## 무효화

| 사건 | 서버 | 앱 |
| --- | --- | --- |
| 생체 정보 변경(지문·얼굴 추가·삭제) | 변화 없음(서명이 전송되지 않음, `biometric` 블록은 계속 옴) | iOS `.biometryCurrentSet` 키 사용 불가, Android `KeyPermanentlyInvalidatedException`(전송 전 로컬에서 감지) → 로컬 키 삭제, "재등록 대기" 표식, 인증번호 로그인 → 재등록 안내 시트([다시 등록하기] = 서버 공개키 덮어쓰기, [나중에] = 서버 해제) |
| OS 생체 잠금(5회 불일치) | 변화 없음 | 키 유지, deviceSecret만 삭제 → OTP 재로그인 → 재등록 없음 |
| 다른 기기로 교체·다른 계정이 이 기기를 넘겨받음 | `registerDevice` ①②에서 **기기가 같지 않을 때만** 생체 컬럼을 `device_secret_hash`와 함께 비움. 같은 기기가 OTP를 다시 통과해 deviceSecret만 재발급되면 생체 키는 유지(서버 제안) | 다음 로그인 응답 `biometricEnrolled=false` → 로컬 키 삭제 |
| 앱 재설치 | 새 `deviceId`라 위와 같이 정리 | **iOS Secure Enclave 키도 Keychain 항목이라 앱 삭제 뒤에도 남는다.** `fresh-install.ts`의 삭제 목록에 키 별칭을 추가한다. Android는 삭제 때 함께 지워짐 |
| 사용자가 끔(설정 화면, 확인 대화상자) | `DELETE /api/users/me/biometric` | 로컬 키·표식 삭제 |
| 비밀번호 자가 변경(`POST /api/users/me/password`) | 유지(기기 비밀키와 같은 정책, 서버 세션 경유 사용자 결정) | 없음 |
| 임시비밀번호 발급·관리자 초기화 | 관리자 시스템에서 생체 컬럼을 비운다. 서버 CLAUDE.md 운영 체크리스트(`forceLogout` 항목)에 "생체 컬럼 비우기" 추가(서버 쪽 작업) | 다음 로그인 응답으로 로컬 키 정리 |
| 계정 잠김·정지 | 키 유지, 로그인 때 `ACCOUNT_LOCKED`·`ACCOUNT_SUSPENDED`로 차단 | 기존 안내 화면 |
| TOTP로 전환 | 로그인·등록 모두 실패, 생체 컬럼 비움 | 로컬 키 정리 |

앱과 서버 상태 불일치는 로그인 응답 `SessionResult.biometricEnrolled`로 맞춘다: 서버가 `false`인데 로컬 키가 있으면 지운다.

## 기존 게이트(`requireBiometric`)의 역할

- **남긴다. UI 전용이며 보안 경계가 아니다.** 서버와 무관한 화면 보호(예정: 홈 금액 보이기)에만 쓴다. 문서와 주석에 이렇게 적는다.
- 로그인과, 서버가 막아야 하는 민감한 쓰기 동작은 crypto-bound를 쓴다. 서버 step-up(`purpose: STEP_UP` → `stepUpToken`, challenge 키, `aud/typ=stepup`, 5분, 세션 jti 바인딩)은 사용처가 정해질 때 만든다(pending 15번).

## 서버 API 초안 (사용자 승인 대상)

### 저장 (`user_info` 컬럼, 2026-12-02 사용자 결정)

`user_info` 컬럼 추가(안 A, 서버 세션 동의). 기기가 1:1이고 정리 로직이 `registerDevice` 한 곳에 있어서다. 쓰지 않은 안 B(별도 `biometric_credential` 테이블)는 여러 기기를 허용할 때 유리하다.

| 컬럼 | 형식 | 설명 |
| --- | --- | --- |
| `bio_key_id` | char(64) null | SHA-256(SPKI) hex, 서버가 계산 |
| `bio_public_key` | varchar(200) null | P-256 SPKI base64url |
| `bio_attestation` | varchar(16) null | `HARDWARE` / `STRONGBOX` / `APP_ATTEST` / `NONE` |
| `bio_registered_at` | datetime null | |
| `bio_last_used_at` | datetime null | |

Redis: `auth:bio:chal:{challengeId}`, TTL 120초, `GETDEL`로 소진(`RedisIntegrityNonceStore`와 같은 패턴).

### 엔드포인트

| 메서드·경로 | 인증 | 요청 | 응답 |
| --- | --- | --- | --- |
| `POST /api/users/me/biometric/challenge` | JWT | `{ purpose: "ENROLL" }` | `{ challengeId, payload, expiresIn }` |
| `POST /api/users/me/biometric` | JWT | `{ challengeId, publicKey, signature, deviceSecret, attestation? }` | `{ enrolled: true }` |
| `DELETE /api/users/me/biometric` | JWT | — | `{ enrolled: false }` (멱등) |
| `POST /api/auth/biometric/challenge` | 없음 | `{ device, integrity? }` | `{ challengeId, payload, expiresIn }` (항상 발급) |
| `POST /api/auth/biometric/login` | 없음 | `{ challengeId, signature, device, deviceSecret, integrity? }` | 기존 `LoginStep` |
| (향후) `POST /api/auth/biometric/step-up` | JWT | `{ challengeId, signature }` | `{ stepUpToken }` |

`attestation`: Android `{ androidCertChain: string[] }`, iOS `{ appAttestKeyId, assertion }`(clientDataHash = SHA-256(payload ‖ publicKey)).
로그인 완료 응답(`SessionResult`)에 `biometricEnrolled: boolean`을 추가한다.

### 오류 코드

| status | code | 언제 |
| --- | --- | --- |
| 401 | `BIOMETRIC_INVALID` (신규) | 생체 로그인 실패 전부(챌린지 없음·재사용, 기기·deviceSecret 불일치, 미등록, 서명 불일치). 계정 실패 횟수는 deviceId + deviceSecret 일치 뒤의 서명 실패만 올린다 |
| 400 | `BIOMETRIC_KEY_INVALID` (신규) | 등록: P-256 SPKI 아님, 소유 증명 서명 불일치, 증명 실패(ENFORCE) |
| 400 | `BIOMETRIC_ENROLL_REJECTED` (신규, 이름은 서버가 정함) | 등록 조건부 UPDATE 0행(기기 변경·deviceSecret 재발급·TOTP) |
| 401 | `CHALLENGE_EXPIRED` (재사용) | 등록 챌린지 없음·만료·세션 불일치 |
| 400 | `ACCOUNT_LOCKED`, `ACCOUNT_SUSPENDED`, `UNSUPPORTED_LOGIN_TYPE`, `DEVICE_INSECURE` (재사용) | 기존 의미 그대로 |

### 서버 구현 메모 (서버 세션 검토 의견)

- `/api/auth/**`는 이미 permitAll이다.
- 새 서비스는 `auth/application`에 둔다(`LoginCompletion.complete`가 package-private). 단계 순서는 위 "생체 인증 로그인"을 따른다.
- 감사: `AuthAuditFilter.EVENTS`에 `BIO_CHALLENGE`, `BIO_LOGIN`, `BIO_ENROLL`, `BIO_DELETE` 추가(10개를 넘으면 `Map.of` → `Map.ofEntries`).
- Logbook에서 `signature`, `publicKey`, `attestation`, `deviceSecret`을 가린다.
- 증명 검증은 별도 포트 `BiometricKeyAttestationVerifier`(모드 OFF / AUDIT / ENFORCE).
  - Android 체인: Google 루트, 폐기 목록, challenge, purpose SIGN, userAuthRequired, `BIOMETRIC_STRONG`, origin GENERATED, TEE/StrongBox, 패키지명·서명 digest. Google 증명 루트 교체에 대비해 신뢰 루트를 설정으로 갱신할 수 있게 한다.
  - iOS: App Attest는 앱 인스턴스만 증명한다. `APP_ATTEST`는 "정품 앱이 생체 공개키 해시에 서명했다"는 뜻이다.

## 기기 무결성·증명 (2026-12-02 사용자 결정)

Play Integrity·App Attest와 키 증명은 **당분간 AUDIT**(기록만, 차단 안 함)이다. 생체 로그인·등록 요청은 기존 로그인과 같은 `device.integrity`를 실을 수 있다.

- TODO: 무결성(Play Integrity standard request, App Attest)과 `BiometricKeyAttestationVerifier`를 ENFORCE로 올린다. 서버는 AUDIT→ENFORCE TODO 주석을 `DeviceIntegrityService`와 `application.yaml`에 추가했다(서버 커밋 f2d86c9). 앱 쪽 주석은 main 세션이 단다.
- 키 증명(Key Attestation·App Attest 바인딩)을 언제 강제할지는 보류다. 사용자가 기기 무결성과 함께 따로 논의한다.

## 설계 후에도 남는 위협

| 위협 | 설계로 막히는가 | 추가 대책 |
| --- | --- | --- |
| 후킹으로 생체 결과 위조 | 막힘. 서명 없이는 서버 통과 불가 | — |
| 서명·deviceSecret 가로채기 후 재전송 | 막힘. 챌린지 일회용·120초·용도·기기 바인딩 | — |
| 서버 DB 유출 | 공개키뿐이라 위조 불가 | — |
| 루팅·후킹된 기기에서 사용자가 생체 인증할 때 공격자 챌린지에 서명시킴(실시간 악용) | 키는 못 빼지만 그 순간의 서명은 악용 가능 | Play Integrity·App Attest ENFORCE로 변조 앱·루팅 기기 차단 |
| 소프트웨어 Keystore 기기, 변조된 앱이 만든 키 등록 | AUDIT 동안은 기록만 | Key Attestation(TEE/StrongBox, 패키지 서명) ENFORCE |
| iOS 키가 Secure Enclave에서 생성됐는지 서버가 직접 증명할 방법 없음 | 플랫폼 한계 | App Attest로 정품 앱 바인딩 |
| 탈취한 액세스 토큰으로 세션 안에서 키 등록 | deviceSecret 필요 + jti 바인딩 + 감사 로그 | (비밀번호 재입력은 사용자 결정으로 안 함) |
| 강요, 잠든 사용자, 약한 얼굴 인식 | Class 3 강제로 일부 완화 | 정책 영역 |
| 로그인 뒤 메모리 토큰 탈취 | 이 설계와 무관(기존과 같음) | 무결성 ENFORCE |
| 중간자(MITM)가 서버 응답을 바꿔 키 삭제를 유도(`biometricKeyId` 위조 → 다른 키 안내 → [나중에]) | 결과는 생체 로그인을 못 쓰는 것(DoS)뿐, 인증 우회 없음. TLS가 1차 방어 | 인증서 피닝은 별도 결정(2026-12-03 2차 레드팀 I-1, 고치지 않음) |
| 탈취한 토큰으로 step-up 인증번호 오답을 넣어 계정 잠금 | 로그인과 같은 5회 공용 카운터라 가능(DoS) | 사용자가 승인한 공용 카운터 설계의 트레이드오프(2차 레드팀 I-3, 고치지 않음) |

## 출처

- OWASP MASTG Local Authentication(event-bound vs crypto-bound), MASVS-AUTH, MASTG-BEST-0037(생체 등록 변경 뒤 재인증으로 새 키 생성), MASWE-0022
- Android Developers "Show a biometric authentication dialog"(CryptoObject, `BIOMETRIC_STRONG`), Key Attestation
- Apple "Protecting keys with the Secure Enclave", App Attest(DeviceCheck)
- Expo SDK 58 SecureStore `requireAuthentication`: https://docs.expo.dev/versions/v58.0.0/sdk/securestore/
- npm `react-native-biometrics` 3.0.1(2022-09), GitHub SelfLender/react-native-biometrics `ios/ReactNativeBiometrics.m`
- NIST SP 800-63B-4 §3.2.2 (인증 실패 시도 제한), FIDO/WebAuthn 서버 관행(assertion 실패를 로그인 잠금에 합산, 성공 시 초기화)
- Android Keystore 문서(사용자 인증 키 무효화 조건: 생체 등록 변경·잠금 화면 해제), Apple `SecAccessControlCreateFlags.biometryCurrentSet`
- 서버 코드: `SessionService`, `AccountLockService`, `ChallengeService`, `LoginService`, `LoginCompletion`, `DeviceIntegrityService`, `UserInfoRepositoryImpl.registerDevice`, `ddl_user_info.sql`
