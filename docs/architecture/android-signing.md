# Android 출시 서명 (업로드 키)

Google Play에 올릴 앱 파일(AAB)은 우리만 가진 키로 서명해야 한다. 이 문서는 그 키를 만들고 보관하고 쓰는 방법이다.
키 파일과 비밀번호는 **저장소에 절대 올리지 않는다**(공개 저장소다). 채팅·이메일로도 보내지 않는다.

## 키는 두 개다

| 키 | 누가 가지나 | 하는 일 |
| --- | --- | --- |
| **업로드 키** | 우리(아래에서 만듦) | Play Console에 올리는 파일이 우리가 보낸 것임을 증명한다. 잃어버려도 재설정할 수 있다 |
| **앱 서명 키** | Google(Play App Signing) | 사용자 휴대폰에 설치되는 앱의 최종 서명. 새 앱은 Google이 만들어 보관한다 |

## 1. 업로드 키 만들기 (한 번만)

터미널에서 직접 실행한다.

```bash
mkdir -p ~/keys && chmod 700 ~/keys
keytool -genkeypair -v -storetype PKCS12 -keystore ~/keys/korpay-upload.jks -alias korpay-upload -keyalg RSA -keysize 2048 -validity 10000
```

- 비밀번호를 물으면 비밀번호 관리자가 만든 긴 값을 넣는다(영문·숫자만. `\` 같은 기호는 아래 설정 파일에서 다르게 읽힌다). 입력해도 화면에 보이지 않는 것이 정상이다.
- 이름·조직을 물으면 회사 정보만 넣는다. 인증서에 남아 누구나 볼 수 있으므로 개인 이름·이메일은 넣지 않는다.
- `-validity 10000`은 유효 기간(일), 약 27년이다.

## 2. 보관

1. 비밀번호 관리자(1Password 등)에 **키 파일, 비밀번호, 별칭(`korpay-upload`)** 을 함께 저장한다.
2. 다른 곳에 한 벌 더 둔다(예: 암호화한 USB). 이 컴퓨터가 고장 나도 남아 있어야 한다.

## 3. 이 컴퓨터에 연결

`~/.gradle/gradle.properties`(없으면 새로 만든다. 프로젝트 폴더가 아니라 **홈 폴더**의 `.gradle`)에 네 줄을 넣는다.

```properties
KORPAY_UPLOAD_STORE_FILE=/Users/<내 계정>/keys/korpay-upload.jks
KORPAY_UPLOAD_KEY_ALIAS=korpay-upload
KORPAY_UPLOAD_STORE_PASSWORD=<비밀번호>
KORPAY_UPLOAD_KEY_PASSWORD=<같은 비밀번호>
```

- 경로는 `/Users/`부터 전부 쓴다. `~`는 인식하지 않는다. `android/` 폴더는 prebuild가 지우므로 키를 그 안에 두지 않는다.
- 이 형식(PKCS12)은 키 비밀번호가 저장소 비밀번호와 같으므로 두 줄에 같은 값을 쓴다.
- 나만 읽게 한다: `chmod 600 ~/.gradle/gradle.properties`

## 4. 출시용 파일 만들기

```bash
npm run prebuild:release -- --platform android
cd android && ./gradlew :app:bundleRelease
```

결과: `android/app/build/outputs/bundle/release/app-release.aab`. 어떤 키로 서명됐는지는 `keytool -printcert -jarfile <aab 파일>`로 본다.

"출시(release) 빌드에 필요한 업로드 키 설정이 없습니다"로 멈추면 3번의 네 줄 중 빠진 것이 메시지에 나온다. 디버그 키로 서명된 출시 파일이 만들어지지 않게 일부러 멈추는 것이다. 개발 빌드(`npx expo run:android`)는 키가 없어도 된다. 릴리스 모드로 기기에서 확인하는 빌드(`--variant release`)는 키가 필요하다.

난독화(R8)는 Expo 58 기본값으로 켜져 있고, 안 쓰는 리소스 빼기는 `app.config.ts`(`expo-build-properties`)에서 켠다. 난독화된 Java/Kotlin 오류를 읽게 해 주는 해독 파일(`proguard.map`)은 AAB 안에 자동으로 들어간다(2026-12-23 확인: `unzip -l <aab 파일> | grep proguard.map`). 그래서 Play Console에는 따로 올리지 않는다. Sentry에는 올라가지 않으므로 Sentry의 Android 네이티브 오류는 난독화된 이름으로 보인다(JS 오류는 소스맵으로 읽힌다). Sentry 자동 업로드 설정은 아직 실험 기능이라 쓰지 않는다.

구현: `plugins/withUploadSigning.js`. EAS Build를 도입하면 서명 값을 넣는 방식이 달라지므로 이 플러그인과 함께 다시 확인한다.

## 5. Play Console에 처음 올릴 때

1. 새 앱은 Play App Signing이 자동으로 켜진다. 앱 서명 키는 Google이 만든 것을 그대로 쓴다.
2. 처음 올린 AAB의 서명이 업로드 키로 등록된다. 다음부터 같은 키로 서명해야 받아 준다.
3. **패키지명(`applicationId`)이 `com.korpay.merchant`인지 확인한다**(2026-12-22 결정, 변경 순서는 `docs/pending-decisions.md` T13). 옛 앱 이름 `com.korpay.mms`로는 새 앱을 만들 수 없다. 한 번 올린 앱의 패키지명은 바꿀 수 없다.

## 6. 올린 뒤 할 일: 앱 서명 키 지문(SHA-256) 등록

사용자 휴대폰의 앱은 Google의 **앱 서명 키**로 서명된다. 아래에는 업로드 키가 아니라 Play Console의 Play 앱 서명 화면 "앱 서명 키"에 나온 SHA-256을 넣는다. 지문이 여러 개 보이면(새 앱의 하이브리드 서명) 모두 넣는다.

- 서버의 Play Integrity 설정: 패키지명 + SHA-256(`docs/pending-decisions.md` #3, `docs/architecture/device-binding.md`)
- Firebase 콘솔 → 프로젝트 설정 → Android 앱 → SHA 인증서 지문. 패키지명이 바뀌면 Firebase에 Android 앱을 새로 등록하고 `google-services.json`도 다시 받는다.
- Android App Links를 쓰게 되면 `assetlinks.json`

## 업로드 키를 잃어버렸거나 유출됐을 때

앱을 잃는 것은 아니다. 앱 서명 키는 Google에 있으므로 업로드 키만 바꾼다.

1. 1번 명령으로 새 키를 만든다(파일 이름은 다르게, 예: `korpay-upload-2.jks`).
2. 인증서(공개해도 되는 부분)를 뽑는다: `keytool -export -rfc -keystore ~/keys/korpay-upload-2.jks -alias korpay-upload -file ~/keys/upload_certificate.pem`
3. Play Console의 Play 앱 서명 화면 → 업로드 키 인증서 → **업로드 키 재설정 요청**에서 이유를 고르고 `.pem` 파일을 올린다. 키 파일(`.jks`)은 올리지 않는다.
4. 승인되면 `~/.gradle/gradle.properties`와 백업을 새 키로 바꾼다.

## 참고 문서

- React Native: https://reactnative.dev/docs/signed-apk-android
- Expo 로컬 출시 빌드: https://docs.expo.dev/guides/local-app-production/
- Play App Signing: https://support.google.com/googleplay/android-developer/answer/9842756
