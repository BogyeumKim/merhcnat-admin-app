# 사용자가 정할 것 (대기 목록)

사용자 결정이 필요한 항목을 둔다. 2026-11-29 사용자 지시: **디자인 관련** 결정은 조사 후 세션이 정하고 도메인 관련만 묻는다. 디자인이 아닌 기능·보안·구조 결정은 계속 사용자에게 묻는다. 보안을 최우선으로 한다. 결정되면 `docs/decisions.md`에 행을 추가하고 아래 "결정됨"으로 옮긴다.
최종 갱신: 2026-12-23

## 사용자 확인이 필요한 것 (도메인)

| # | 항목 | 배경 | 관련 |
|---|---|---|---|
| 3 | 기기 무결성 2단계 자격 증명 | 앱은 Android(Play Integrity standard)·iOS(App Attest) 모두 구현됨(2026-12-13, 서버 main f6d5b7b 계약). 값이 없으면 서버 AUDIT이 `UNVERIFIED`로 기록만 한다. **사용자가 줄 것**: (1) Android: Play Integrity API를 켠 Google Cloud 프로젝트, Play Console 앱 연결, Play Console → 앱 무결성 → 무결성 API 응답 설정에서 선택 응답 "기기 속성(deviceAttributes)" 켜기(서버 c6445cd: Android 12 이하는 STRONG 판정 요구, 안 켜면 이 규칙이 동작하지 않음), 서버 복호화용 서비스 계정(서버 환경 변수), 서버 설정용 패키지명·앱 서명 인증서 SHA-256. **앱 필수**: Google Cloud 프로젝트 번호 = Play Console → 앱 무결성(App integrity)에 연결한 Google Cloud 프로젝트의 숫자 "프로젝트 번호"(project number, 프로젝트 ID 아님, 공개 값) → `EXPO_PUBLIC_PLAY_CLOUD_PROJECT_NUMBER`. 없으면 Android는 무결성을 보내지 않는다(서버 `MISSING`). (2) iOS: Apple Team ID·bundle id(서버 설정), Apple Developer App ID에 App Attest capability(앱 entitlement는 `development`로 넣어 둠, 배포본은 Apple이 production 사용). (3) 운영 DB `device_attest_key` 테이블. (4) 운영 ENFORCE 전환 시점: 옛 앱은 `integrity`를 보내지 않으므로 **필수 업데이트를 먼저** 건다. | `docs/architecture/device-binding.md` |
| 4 | 계정 잠금 정책 | 자동 해제 시간 등 정책(서버 세션이 확인 요청). 배경은 비공개 메모(`docs/private/`, git 제외). | 서버 |
| 5 | 정산 탭 조회 범위 | 3·4·5·9 계정이 정산을 어디까지 볼 수 있는지. | 정산 탭 |
| 6 | 운영 웹 서빙 방식 | Spring Boot 직접 서빙(같은 출처) vs 별도 주소 + CORS. 회사 인프라 결정. | 웹, 서버 |
| 7 | 계정 유형별 메뉴 권한(capability) 재설계 | 사용자가 새로 설계 예정. 2(GID) 분류(앱은 영업 계층형, 웹·서버는 group), 그룹 계정 결제 가맹점 선택 등 포함. | `features/auth/session/model/capabilities.ts` |
| 8 | 정산 주기(D1 등) 데이터 위치 | 선지급 가능 여부의 근거 데이터. 새 merchant 테이블에 컬럼이 없다. 홈 진입점은 2026-12-22 삭제했고 정산 화면 진입점은 T15. | 서버, 앱 홈 |
| 9 | 거래·정산 데이터 출처, 카카오톡 상담 채널 주소 | 홈 대시보드·거래·정산 API의 데이터 출처(서버 세션이 확인 요청), 카카오 채널 링크 주소(운영 값). | 서버, 앱, 웹 |
| 10-2 | 홈 요약 타일 금액 자릿수 상한 | 이전 `@expo/ui` 홈은 반 폭 타일에 9자리(10억 원 미만)까지 한 줄을 보장했다(`tile-metrics`, 2026-12-06 백업과 함께 삭제). 2026-12-02 RN 홈은 `flexWrap`이라 한 줄에 안 들어가면 타일이 아래 줄로 내려간다. 여러 가맹점 합산(3·4·5·9) 월 매출이 10억 원 이상일 수 있는지에 따라 기준 폭을 넓히거나(나란히 두는 기기 감소) 큰 금액 표기(예: 12.8억)를 정한다. | 앱 홈 |
| 11 | 홈·전체메뉴 추가 항목의 서버 데이터 (2026-12-03 조사) | 판매자 앱 레퍼런스(토스페이먼츠 상점관리자, KG이니시스, 카카오페이 사장님플러스, 캐시노트, Square, Shopify, Stripe 등)에 흔하고 우리 앱에 없는 항목. 1순위: 정산 달력(입금 예정), 미입금·지급보류 표시(홈 할 일), 부가세 신고자료·신고 기간 안내. 2순위: 알림 설정, 매출 리포트(시간대·요일·전주 대비), 서류 발급·엑셀, 정산 계좌·수수료 조회. **2026-12-03 일부 더미 구현(홈 표준안)**: 확인할 일 "미입금·지급보류" 행(`/settlement/payout-holds`), "이번 주 정산" 카드(월–금 입금, 링크 `/settlement/calendar`), 부가세 신고 기한 카드(개인 일반과세자 1월·7월 25일 가정, 주말·공휴일 이월·법인 예정신고·간이과세자 미반영), 매출 리포트 미리보기(이번 주 vs 지난주 같은 기간, 2시간 단위 시간대, 링크 `/transactions/sales-report`). 값은 `features/home/model/dashboard-preview.ts`(더미, 둥근 예시 금액)이고(부가세 카드·계산은 2026-12-22 삭제) 바꿀 곳은 `hooks/use-home-screen.ts` 한 곳. 서버가 줄 필드 후보: `payoutHoldCount`, 이번 주(또는 기간) 일별 입금 예정 `[{date, amount}]`, 사업자 과세 유형·신고 기한, `thisWeekSales`·`lastWeekSalesToDate`·`hourlySales[12]`. 나머지(알림 설정, 서류 발급·엑셀, 정산 계좌·수수료 조회)는 보류. **정할 것**: 서버가 줄 수 있는 데이터와 넣을 항목, 단말기 관리 포함 여부. 직원 계정은 7번(capability 재설계)과 겹쳐 보류. | 서버, 앱 홈, 웹 전체메뉴 |
| 12 | 넓은 창 전체메뉴 list-detail (2026-12-03 조사) | 넓은 창(≥840dp) 설정·메뉴의 플랫폼 표준은 최대 폭 단일 열 또는 list-detail(Android 12L 설정, `PreferenceHeaderFragmentCompat`, 카카오톡·밴드의 Duo 대응). 1단계로 단일 열(최대 폭, 가운데)을 웹에 적용함. 2단계로 넓은 창에서 왼쪽 메뉴·오른쪽 상세(list-detail)로 갈지. 웹 중첩 라우팅이 필요해 작업량이 큼. | 웹 전체메뉴·정산 |
| 18 | 홈 "내 가맹점" 상태 행 문구 | 정상이 아닐 때 지금은 더미 문구 "확인 필요"(본문색 + 주의 아이콘)를 보인다(2026-12-06, 행은 늘 보임). 서버 상태 값(정지·해지·심사 중 등)별로 사장님께 보일 문구와, 누르면 안내할 곳이 필요한지 정한다. | 앱 홈 `store-info-card.tsx`, 서버 |
| 10-1 | 거래 조회 기간 상한 | 웹 거래 필터 "직접 설정" 기간의 최대 길이(예: 3개월, 1년). 서버 조회 부하·데이터 보관 기간과 연결된 업무 결정. | 웹 거래 필터, 서버 |
| 19 | 홈 "오늘 결제 수단" 구분 기준 (2026-12-23) | 서버가 확인한 결과 지금 거래 자료로는 신용·체크·간편결제·계좌이체를 한 막대로 나눌 수 없다(신용·체크 구분값의 뜻이 정해지지 않았고, 간편결제는 다른 기준이라 겹치며, 계좌이체는 구분값이 없다). 후보: (1) 신용·체크·그 외(추천, 어느 값이 체크인지 확인 필요), (2) 단말기·키인·온라인·정기결제·간편결제(가맹점이 하나면 대개 한 항목 100%), (3) 카드 삭제. 정해질 때까지 출시 빌드는 "준비 중". 2026-12-23 서버 세션이 코드·문서를 다시 찾았지만 어느 값이 체크인지 근거가 없었다: 사용자가 값을 알려 주면 `{credit, debit, other}`로 만든다. 취소가 더 많은 항목은 음수일 수 있어 막대에서 처리해야 한다. | 앱 홈 `payment-mix-card.tsx`, 서버 |

## TODO (사용자 지시, 구현 보류)

| # | 항목 | 내용 | 관련 |
|---|---|---|---|
| T2 | 홈을 "길게"로 방향 변경 | `docs/architecture/home-menu.md`의 "홈은 짧게" 방침을 바꾼다. 추가할 정보는 사용자가 토스·당근 화면을 보여준 뒤 정한다(조사는 미리). | 앱 홈 |
| T3 | iPhone Duo 반쯤 접힘(tabletop/book 자세) | iPhone Duo half-folded (tabletop/book posture): switching home 2:1 to 1:1 or avoiding the fold needs posture info. SDK 58 `expo-hinge` gives only angle/status (no fold rect) and its docs say "Use hinge state for interactions and effects, not for layout"; third-party foldable libs have <10 stars. Deferred by user 2026-12-06. | 앱 홈, `src/shared/theme/layout.ts` |
| T4 | 빠른 로그인: OS 비밀번호 저장·자동 완성 | **Android 완료(2026-12-20)**: 로그인 성공 직후 자동 완성 세션을 commit해(`modules/autofill`, `shared/lib/autofill`) 비밀번호 관리자(Google 비밀번호 관리자, 삼성패스: 같은 Android 자동 완성 경로)가 저장을 제안하고, 다음 로그인 때 아이디 칸에서 저장된 계정을 골라 두 칸을 채운다. 채운 칸의 노란 배경은 없앴다. 에뮬레이터에서 테스트용 자동 완성 서비스로 저장·다시 채우기 확인. Google 서비스는 계정 로그인 없는 에뮬레이터에서 요청에 응답하지 않아 확인 못 함, **삼성패스는 실제 삼성 폰에서 확인 필요**. **iOS 대기**: Team ID와 도메인의 AASA가 필요하다 → T7. 앱이 따로 저장하지 않고 OS 저장소를 쓴다. 현재 로그인 방식(아이디·비밀번호 + 2단계 인증, 매 실행)은 유지. 상세 `docs/architecture/login-ui.md` | 로그인 |
| T5 | 앱 아이콘 | 앱 아이콘: 실제 Korpay 아이콘 이미지 받은 뒤 교체(추후). | `app.config.ts`, `assets/images` |
| T6 | Sentry 안 쓰는 Auth Token 정리(나중에 일괄, 2026-12-13 사용자 지시) | Sentry 조직 korpay-za의 안 쓰는 Auth Token 정리 — merchant-app-build-upload (2026-12-13 생성, 값 분실, 사용처 없음, 현재 키는 merchant-app-build-upload-2), Generated by Sentry Wizard on 2024-03-07 2개(옛 MMS 시절, 사용 여부 확인 후). 폐기는 org:write 권한(관리자 승인) 필요. git 노출 아님. merchant-server-build-upload는 서버가 쓰므로 건드리지 않는다. | Sentry 조직 설정 |
| T7 | iOS 비밀번호 자동 저장(암호 자동 완성) 연결 | 새 스토어 앱으로 출시하므로(옛 앱 업데이트 아님) iOS 번들 ID가 `com.korpay.merchant`로 바뀐다(T13). 바꾼 뒤 진행한다. (1) Apple Team ID는 5HW35FJGSZ, 도메인은 회사 소개 사이트 www.korpay.com(웹 로그인은 필요 없음). (2) `https://www.korpay.com/.well-known/apple-app-site-association`을 올린다: 확장자 없음, https, 리다이렉트 없음, Content-Type `application/json`. 내용 `{"webcredentials":{"apps":["5HW35FJGSZ.com.korpay.merchant"]}}`(비밀 값 아님). (3) 앱: `app.config.ts`의 `ios.associatedDomains: ["webcredentials:www.korpay.com"]`(지금은 넣지 않음), Apple Developer 포털에서 새 App ID에 Associated Domains capability를 켠다. (4) 그 뒤 iOS 시뮬레이터나 기기에서 저장 제안과 다시 채우기를 확인한다. 참고: 새 앱은 Android 패키지명도 바뀔 수 있고, #3의 App Attest·Play Integrity 항목도 같은 Team ID와 ID를 쓴다. | `app.config.ts`, 웹 서버(www.korpay.com), Apple Developer |
| T8 | 알림 발송 시 사라진 푸시 주소 정리(서버, 2026-12-20 사용자 지시) | 실제 알림 발송을 만들 때 함께 넣는다. Expo Push 영수증(약 15분 뒤 조회)이나 APNs/FCM 응답이 `DeviceNotRegistered`(APNs 410 Unregistered, FCM UNREGISTERED)면 그 기기의 푸시 토큰을 DB에서 지우고 그 주소로 다시 보내지 않는다(Firebase·Apple·Expo 권장). 앱 변경 없음: 다음 로그인·포그라운드 복귀 동기화가 새 토큰을 다시 등록한다. 서버 세션 TODO에도 등록. | 서버 발송 모듈, `docs/architecture/device-binding.md` |
| T9 | 앱 안 개인정보처리방침 링크 + 스토어 개인정보 신고(2026-12-20 사용자 지시) | 출시 필수: Apple 5.1.1(i)은 앱 안 링크를 요구하고 개인정보보호법 §30은 공개를 요구한다. 방침 URL이 정해지면 설정(또는 웹 전체메뉴)에 링크를 둔다. iOS 개인정보 매니페스트(`app.config.ts` `ios.privacyManifests`)에 수집 항목(Sentry 진단·성능, Firebase 분석, 기기 ID, 푸시 토큰, 분석 사용자 ID)을 넣고 App Store 개인정보 라벨·Play 데이터 보안 양식을 같은 내용으로 채운다. | `src/features/settings`, `app.config.ts`, 스토어 콘솔 |
| T10 | EAS Update(앱을 스토어 없이 JS 수정 배포) 도입(2026-12-20 사용자 결정: 쓴다) | 새 앱으로 출시하므로 처음부터 넣는다. `expo-updates` + `runtimeVersion` 정책(appVersion 등) + 업데이트 서명(code signing) + 채널(production/preview). 네이티브 변경은 계속 스토어 빌드로 배포한다. EAS 프로젝트 연결이 필요하다. | `app.config.ts`, 배포 문서 |
| T11 | 푸시 탭 → 알림함 항목 경로 허용(웹 알림함 실연결 뒤) | 경로 이름은 웹과 합의함: `/menu/notifications/<id>`(id `[A-Za-z0-9_-]{1,64}`, 쿼리 없음, 웹이 단건 조회·읽음 처리 뒤 notice는 `/menu/notices/<id>`, 거래·정산은 `nav.openTab`으로 이동, 화면 없음). 서버 `GET /api/notifications/{id}`·항목 `target {type,id}`가 생기고 웹 화면이 만들어지면 `pushPathOf`(`features/web-tabs/model/web-paths.ts`) 허용 목록과 `__tests__/bridge.test.ts` 표에 추가한다. 그 전까지 거래·정산 푸시는 알림함 목록(`/menu/notifications`)으로 보낸다. | 앱 `web-paths.ts`, 웹 알림함, 서버 알림 API |
| T12 | Android 업로드 키 만들기(2026-12-22 사용자 지시, **사용자가 할 일**) | 플레이스토어에 처음 올리기 전에 만든다(새 앱이라 기존 키는 필요 없음). 명령어 한 줄로 만들고 파일과 비밀번호를 비밀번호 관리자와 다른 한 곳에 보관한 뒤(git 금지) `~/.gradle/gradle.properties`에 연결한다. 키가 없으면 출시 빌드는 멈춘다. 고객 폰에 설치되는 앱의 서명 키는 구글이 보관하고(Play 앱 서명), 업로드 키는 잃어버려도 구글에 요청해 바꿀 수 있다. iPhone은 Apple 개발자 계정의 인증서를 쓰므로 필요 없다. 새 패키지명으로 바꾼 뒤(T13) 올린다. 올린 뒤 앱 서명 키 SHA-256을 서버(#3)와 Firebase에 넣는다. | `docs/architecture/android-signing.md` |
| T13 | 앱 고유 이름을 `com.korpay.merchant`로 변경(2026-12-22 사용자 결정, Android·iOS 같음) | (1) **사용자**: Play Console·Apple Developer에서 이 이름을 쓸 수 있는지 확인하고 Apple에 App ID를 만든다(Push Notifications, App Attest, Associated Domains 켜기). (2) **사용자**: Firebase에 Android·iOS 앱을 새 이름으로 추가하고 `google-services.json`·`GoogleService-Info.plist`를 새로 받는다. iOS 푸시용 APNs 키도 새 iOS 앱에 등록한다. (3) 앱: `app.config.ts`의 `bundleIdentifier`·`package`와 버전 시작 값을 바꾸고 두 플랫폼 빌드·로그인·푸시를 확인한다. (4) 서버: Play Integrity 패키지명, App Attest 앱 ID(Team ID + 번들 ID) 설정. (5) T7의 AASA에 새 번들 ID를 넣는다. 이름이 바뀌면 시험 기기에는 다른 앱으로 설치된다(기기 등록·생체 로그인 다시). | `app.config.ts`, Firebase, Apple Developer, Play Console, 서버 설정 |
| T14 | 부가세 신고 기간 알림(2026-12-22 사용자 지시) | 홈 부가세 행을 뺀 대신 신고 기간에 알림(푸시·알림함)으로 알려준다. 서버 발송 모듈과 기한 기준(과세 유형, 주말·공휴일 이월)이 정해진 뒤 만든다. | 서버 발송 모듈, 웹 알림함 |
| T15 | 정산 화면의 선지급 진입점(2026-12-22 사용자 지시) | 서버가 가맹점별 선지급 가능 여부를 보내고 신청 화면이 생기면, 대상 가맹점에만 정산 화면에 진입점을 둔다. | 서버, 웹 정산 탭 |
| T16 | 펼친 Duo 웹 탭의 가장자리 밀어 뒤로 가기(2026-12-23 확인) | `WebScreen`의 왼쪽 여백 때문에 WebView가 화면 끝에서 시작하지 않아 iOS 밀기가 닿지 않는 것으로 보인다(코드 추정, 접은 상태는 됨). 여백을 없애면 WebView 폭이 783 → 867로 늘어 목록·상세 두 칸이 되고 내용이 왼쪽으로 42 치우친다. 두 칸 화면을 Duo에서 확인하면서 함께 바꾼다. | `src/shared/ui/web-screen/web-screen.tsx`, 웹 `Page` |

## 서버 계약 후보 (2026-12-06 서버 초안, 도메인 답변 대기)

서버 세션 초안이다. 확정 전이라 앱은 계속 더미 데이터를 쓰고 새 서버 필드를 연결하지 않는다. 현재 서버 DB에는 가맹점(merchant) 데이터만 있다.

| # | 항목 | 초안 | 정할 것 | 관련 |
|---|---|---|---|---|
| S1 | 계정 범위 표시 이름(`displayName`) | `GET /api/merchants/scope`. MID는 지금 가맹점 이름을 쓴다. | 사업자번호 묶음·GID·VID 단계와 VID 그룹 계정의 이름 출처. | 앱 홈 범위 이름표, 웹 |
| S2 | 월별 입금 추이 | `GET /api/deposits/monthly?scope=&months=6..12`. | 진행 중인 달 포함 여부(권장: 끝난 달만). "입금"의 정의(보류·상계 반영)와 출처 테이블. | 앱 홈 |
| S3 | 사업자별 부가세 | (a) 사업자 목록: 불투명 `businessId` + 마스킹한 사업자번호(사용자 결정: 앞 5자리만 표시). (b) 기간별 신고자료. | 신고 단위(반기/분기/연), 금액 구성(공급가액/부가세, 취소 반영), 출처 테이블. | 앱 홈 부가세 카드, 웹 |
| S4 | 정산 달력 `scheduledUntil` | 가장 늦은 입금 예정일(영업일 반영). | 달력 API 전체, 공휴일 출처(내부 테이블 vs 공공데이터 특일 API), D+n·보류 규칙. | 앱 홈 이번 주 정산, 웹 정산 달력 |

## 사용자 확인이 필요한 것 (디자인 아님: 기능·보안)

| # | 항목 | 세션 권장 | 근거 |
|---|---|---|---|
| 15 | **보류(2026-12-02 사용자 지시)** 민감한 쓰기 동작의 재인증(step-up) 적용 범위 | 보호할 동작 목록과 방식. 배경은 비공개 메모(`docs/private/`, git 제외). | `docs/architecture/auth-jwt.md` |
| 16 | **보류(2026-12-02 사용자 지시)** (보안) 홈 금액 숨기기 범위 | 숨기기는 표시 설정이고 서버는 강제하지 않는다(서버 세션 동의). 그러나 거래·정산 WebView 탭은 같은 금액을 그대로 보여 주므로 홈만 숨기면 어깨 너머 보호에 그친다. **정할 것**: (a) 홈만 숨김(현재 계획), (b) 브리지 prefs로 웹 탭 금액도 숨김(웹 계약 변경), (c) 숨김 설정을 앱 재실행 뒤에도 유지할지(kv-store, 비민감 값). 게이트는 "보이기" 쪽에만 건다(세션 권장). | `docs/architecture/webview.md`, `docs/architecture/auth-jwt.md` "보안 모델" |
| 14 | Android 고정 버튼과 키보드 사이 빈 띠(약 48dp, 내비게이션 바 높이가 두 번 계산됨) | Expo에 nav-bar/window-insets padding modifier 요청(외부 전송이라 승인 필요). 키보드 이벤트로 여백을 빼는 우회는 버튼이 튀어 권하지 않음. | `@expo/ui` 58.0.30에 `imePadding`만 있음. `shared/ui/native-form-scroll.android.tsx` |

## 세션이 정한 것 (디자인, 사용자 위임 2026-11-29)

| 항목 | 결정 | 근거 |
|---|---|---|
| 홈 상단 톱니 | 제거. 설정 진입은 웹 전체메뉴 "설정"(`nav.openNative`) 하나 | 진입점 하나(단순성), 두 기기 동작 확인 |
| 하단 탭 | 4개 고정(홈/거래/정산/전체메뉴), 계정별로 숨기지 않음 | Apple HIG(탭 숨김·비활성 금지), NativeTabs 런타임 변경 시 리마운트 |
| 홈 범위 표시 | 홈은 1단계에서 항상 계정 전체, 상단 바 제목 자리에 범위 이름표만 | 단순성 |
| 홈 → 웹 특정 화면 | `nav.open {path}`(경로 허용 목록, 큐, push). 구현은 디자인 확정 뒤(10번) | web과 계약 합의 |
| 범위 시트 첫 포커스 | 제목(검색창 자동 포커스 끔) | 키보드가 목록·버튼을 가림(Fold 확인) |
| 로그아웃 대기 표시 | 넣지 않음(실측 1초 이내, 최대 3초 상한) | 단순성 |
| Android 키보드와 하단 탭 바 | 기본 유지: 키보드가 탭 바를 덮고 `adjustResize`로 내용 영역이 줄어든다(`tabBarRespectsIMEInsets`·탭 바 숨김 구현 안 함). 웹 주 버튼 키보드 보정은 iOS만 | Material 관례(키보드가 하단 내비를 가림), 내장 옵션만 사용(단순성). 에뮬레이터는 하드웨어 키보드 설정 때문에 전체 키보드 겹침을 못 봤으니 실기기에서 재확인 |
| iOS 탭 바와 웹 화면 하단 | 앱 담당: 웹은 탭 바 높이를 더하지 않는다. Duo는 탭 바가 오른쪽 세로로 떠서 겹침 없음(실측). 아래쪽 플로팅 탭 바인 일반 iPhone에서 목록 끝이 가려지면 앱이 처리(WebView를 탭 바 위에서 끝내기 또는 inset 반영). 일반 iPhone은 테스트 기기 밖이라 미확인 | 계약을 한쪽에 둬 이중 여백 방지 |
| iOS 웹 입력 액세서리 바(∧ ∨ ✓) | 유지(`hideKeyboardAccessoryView` 안 씀). 숫자 패드에는 리턴 키가 없어 ✓가 키보드를 닫는 유일한 방법. 웹 하단 바가 보이는 영역(visualViewport) 기준으로 액세서리 바 위에 오도록 웹이 처리 | Duo 실측: 바가 액세서리 바에 약 60px 가려짐 |
| 작은 문제 | 수정: iOS 언어 전환 뒤 뒤로가기 글자, Android 로그아웃 확인 버튼 색 구분, 영어 문구 "advance payout" 통일 | — |

## 결정됨 (최근)

| 날짜 | 결정 |
|---|---|
| 2026-12-13 | (사용자) 결제 요청 금액은 서버 long, 상한 9,999,999,999원(99억), DB는 BIGINT 이상. 서버에 결제 요청 API가 아직 없어 만들 때 적용(서버 세션 기록). 중복 요청 방지(멱등 키)는 이번에 넣지 않는다(사용자 제외 결정). 앱 Sentry 연동 승인(서버 traceId 연결, 로그인 아이디 미전송 기본). Firebase Analytics 사용자 ID는 서버가 사용자마다 한 번 만든 무작위 analytics_id(UUID, push token 저장 표, MMS에는 일련번호 없음)를 로그인 응답 `analyticsId`로 받아 쓴다(아이디 원문·해시 금지). |
| 2026-12-10 | (사용자) 생체 인증 "이 기기에서만 해제"(device-only revoke) 기능은 만들지 않는다. 다시 제안하지 않는다. |
| 2026-12-09 | (사용자) 진동(햅틱) 피드백은 넣지 않는다(앱·웹 모두, `expo-haptics` 미도입). 시스템 기본 진동(iOS 스위치·당겨서 새로고침)은 그대로. 폴더 정리 승인: 앱 `app-status` 통합·기능↔서버 도메인 표·`auth` 하위 영역, 웹 `pages/`·`widgets/scoped-list`(웹 5558978). |
| 2026-12-08 | (사용자) 작은 화면(SE, 펼친 Fold) 로그인: 입력 중 로그인 버튼이 키보드 밑에 있는 현재 동작을 그대로 둔다. 키보드 완료 키로 닫은 뒤 로그인한다. 완료 키 즉시 로그인·keyboard-controller 도입은 하지 않는다. |
| 2026-12-07 | (사용자) 보류 유지: 압류 보류 사유 공개 범위, 부가세 단위(가맹점/사업자), 서버 계약 후보 S1~S4, 평균 정산 주기·수수료율 서버 항목, 앱 정보 약관·개인정보처리방침 주소, 잠긴 계정 연락처 문구. 점검 화면에는 버튼을 두지 않는다. 홈 공지 2줄(카드사 무이자·최근 공지)과 공지 `category`(general·installment, 서버 7888f41) 추가. 인터넷 연결 감지(`expo-network` + TanStack `onlineManager`, `networkMode: always`, 연결 복구 시 자동 새로고침) 유지. expo-router 58.0.34 업그레이드. 앱·웹 라이브러리 교체 일괄 적용(웹 nuqs·i18next는 유지). 테스트 계정 `1234` 기기 등록은 서버에서 바꾸지 않고 원래 기기 재로그인으로 복구. |
| 2026-12-06 | (사용자, 웹 세션 경유) 웹 거래 상세: 메모 줄은 더미로 둔다(메모리 저장, 새로고침하면 사라짐, 서버 API는 실제 연동 단계). 공유는 이번에 넣지 않는다(매출전표·영수증 발급 줄까지만, `nav.share` 같은 브리지 메시지 추가 안 함). |
| 2026-12-04 | (도메인 표의 "홈 더미 이번 달 매출 값", 사용자 결정) 홈 더미의 이번 달 매출은 고정 값(2,843만)이 아니라 이번 달 1일부터 오늘까지 일별 매출 합으로 계산한다(더미는 카드끼리의 일관성 우선, 12/4: 370만). 지난달 같은 날까지도 같은 일별 표에서 계산한다. `features/home/model/home-dummy.ts` `monthToDate` |
| 2026-12-02 | (사용자, TODO T1 완료) 홈은 서버가 선택 블록을 보내든 말든 모든 카드를 같은 자리에 둔다. 값이 없으면 카드 안 빈 상태: 확인할 일 "확인할 일이 없어요", 최근 7일 최소 높이 막대 + "아직 표시할 매출이 없어요"(하루 평균·해석 생략), 결제수단별 같은 문구 한 줄, 내 가맹점은 같은 행에 값 "-", 공지는 "새 공지가 없어요"(누르면 공지 목록). 첫 결제 안내 카드는 7일 카드 빈 상태와 함께 유지. 넓은 창 두 칸에서 약관·버전은 오른쪽 칸 끝(`HomeColumns` `footer`). 서버 필드 형태(여러 가맹점 합산 등)는 홈 디자인 확정 때. |
| 2026-12-02 | (17번) 생체 인증 로그인(crypto-bound) 구현 승인: 메시지 코드(OTP) 계정만, 하드웨어 EC P-256 키(`@sbaiahmed1/react-native-biometrics` 0.17.1)로 서버 챌린지를 JWS ES256으로 서명, 기기 암호 폴백 없음. 로그인 후 등록 제안 시트("다시 보지 않기" 기기 저장), 비밀번호 재입력 없음. OS 생체 잠금은 deviceSecret만 지워 OTP 재로그인(키 유지, 재등록 없음), 키 무효·`BIOMETRIC_INVALID`는 키 삭제 후 다음 로그인에 대화상자 없이 재등록. 이전 "생체 인증은 로그인에 쓰지 않는다" 결정을 대체한다. 서버 1단계 계약은 서버 커밋 ee1d93b. |
| 2026-12-02 | 생체 인증은 로그인에 쓰지 않고, 민감한 앱 내 동작 앞의 세션 단위 게이트(`requireBiometric`)로만 쓴다. 한 번 확인하면 현재 로그인 세션 동안 다시 묻지 않음(메모리, 로그아웃·세션 종료·앱 종료에 초기화). 홈 금액 숨기기 설정 토글은 나중에. |
| 2026-11-29 | 거래·정산·전체메뉴 탭은 React SPA WebView(A안), 홈은 네이티브. 가맹점 탭은 전체메뉴로, 정산 탭 신설. |
| 2026-11-29 | 쓸 수 없는 메뉴는 흐리게 + "미사용" 배지, 누르면 바텀시트로 이유 안내(숨기지 않음). 메뉴 구성은 DB가 아니라 웹 코드에 정적 정의. |
| 2026-11-29 | 웹은 API와 같은 출처로 가정(로컬은 Vite 프록시). 인증은 앱 메모리 토큰을 postMessage로 전달, 웹은 메모리에만 보관. 로그아웃 시 서버 Redis 세션 삭제. nginx·Sentry 미사용. |
| 2026-11-29 | 로그인 성공마다 알림 권한 확인 → 허용이면 토큰, 거부면 `pushEnabled:false`. 스플래시에서 루팅(Magisk·su)·탈옥 검사, 개발자 모드·USB 디버깅은 허용. |
| 2026-11-29 | 계정 잠김·정지 안내는 전체 화면 + 뒤로가기 허용(A안). |
| 2026-11-29 | 테스트 기기는 iPhone Duo 시뮬레이터와 Galaxy Fold 에뮬레이터만. |
| 2026-11-29 | (web 세션 경유 결정) 기능 상태 notApplicable은 요청 메뉴와 발송 내역을 함께 숨김, unavailable·suspended는 흐리게 + 영업담당자 안내. 여러 MID 계정은 "조회는 합산 + 가맹점 필터, 요청 시 쓸 수 있는 MID 선택(1곳이면 생략)". 키인 결제는 웹(SPA)에서 직접 구현(서버 결제 API·PCI 범위 확인 필요, 웹 pending 15번). |
| 2026-11-29 | 현금영수증은 "발행 내역" 조회만 있음(발행하기 없음). 웹 프로젝트 작업은 web 세션이 맡음(같은 worker 방식). |
| 2026-11-29 | 운영(릴리스) 빌드는 에뮬레이터·시뮬레이터를 차단(개발 빌드는 허용). iOS 탈옥 앱 URL 스킴 6개(`LSApplicationQueriesSchemes`) 유지. |
| 2026-11-29 | (서버 세션 경유) 가맹점 기능 상태 규칙 확정: user 테이블에 mid·gid·vid·cono 범위 ID 추가, 정지면 전부 suspended, 단말기·키오스크는 요청 기능 notApplicable(고정), SMS는 payment_type 3·카카오는 4에서 sms_flg로 판단(추후 설정으로 확대), 키인은 keyin_flg, 현금영수증은 payment_type 6만 available. 키인 결제 구현은 PG 사양 확인 전까지 보류. |
| 2026-11-29 | (web 세션 경유) 현금영수증 발행 내역도 서버 상태를 따른다: cashReceipt가 notApplicable이면 메뉴·묶음 숨김, 그룹 계정은 한 곳이라도 available이면 보임("항상 보임" 결정 대체). 키인 메뉴는 상태만 표시하고 누르면 "준비 중". |
| 2026-11-29 | (2026-12-02 폐기) Android `configChanges`에 `fontScale|fontWeightAdjustment`를 운영·개발 빌드 모두 유지(사용자 확인). 2026-12-02 사용자 결정으로 되돌림: OS 기본(토스와 같이 Activity 재생성), 플러그인 삭제. | (삭제됨) `plugins/withAndroidConfigChanges.js` |
| 2026-12-02 | 홈을 RN View/Text/ScrollView/Pressable로 다시 만듦(이전 `@expo/ui` 홈 백업 `legacy-expo-ui/`는 2026-12-06 삭제). 나란한 행은 `flexWrap`, 홈에서 `isLargeText` 분기 없음. 한글 줄바꿈은 RN 기본(Android는 음절 중간에서 끊길 수 있음, 토스와 같음) 수용. 글꼴 크기 변경은 두 플랫폼 모두 OS 기본 동작(Android `configChanges`에서 `fontScale|fontWeightAdjustment` 제거). 폼·시트·설정은 계속 `@expo/ui`. | `features/home/`, `.claude/rules/expo-ui.md`, `docs/architecture/responsive-ui.md` |
| 2026-11-29 | (web 세션 경유) 거래 탭 상태 표시 확정: unavailable 배지 "미사용", suspended "이용 정지", notApplicable "이용 불가"(회색+자물쇠, 이유는 시트에서만). 묶음 위 안내 한 줄은 넣지 않음. 대리점(3·4·5·9)도 문자·카카오 결제 요청 가능(보낼 때 가맹점 선택). 대리점 전용 첫 화면 없음, 모든 계정이 같은 홈·거래 틀. 기존 앱(mms-mobile)을 가장 중요한 참고로 보되 똑같이 할 필요는 없음. |
| 2026-11-29 | (세션 회의 위임, 사용자) 우대사업자 조회는 넣지 않음. 가맹점 정보는 웹 전체메뉴 항목(MID는 내 가맹점 상세, 그 밖은 목록→상세), 앱 홈 "내 가맹점" 카드는 nav.open으로 연다. 카카오 채널 문의는 홈 배너 대신 앱 홈 고객지원 카드와 웹 전체메뉴에 "카카오톡 상담" 행(외부 링크, 주소는 운영 값). |
| 2026-11-29 | (web 세션 경유, 사용자 직접 결정) 웹 CSP `style-src 'unsafe-inline'` 현행 유지(스크립트 인라인은 금지). |
| 2026-11-29 | (사용자 승인, 세션 권장안) 포그라운드 복귀 시 마지막 API 활동에서 15분 지났으면 로컬 로그아웃. 로그인 상태로 복귀 시 알림 권한이 바뀌었으면 서버에 재반영. 웹 오류 리포팅은 외부 도구 없이 앱 개발 로그만(코드만). 가맹점 범위는 웹 탭끼리 브리지로 공유하고 앱 재실행 시 기억하지 않음(세션 메모리). 최근 본 가맹점은 기기에 저장하지 않음. |
| 2026-11-29 | (web 세션 경유, 사용자 결정) 디자인 시안 확정, 구현 시작. 서버 API는 만들지 않고 웹은 더미 데이터로 화면부터 만든다. 앱은 nav.open·범위 공유(`scope.select`/`scope`, "all" 또는 "<단계>:<불투명 ID>", 메모리만)를 구현하고 웹과 핑퐁으로 기기 확인. 홈 범위 이름표 문구는 웹과 같이 "전체 가맹점"/상호. |
| 2026-11-30 | (web 세션 경유, 사용자 결정) 정산 목록(정산내역, 선지급 내역)도 거래 목록과 같은 틀로 옮겨 공유 범위를 따른다. 가맹점 정보는 범위를 따르지 않고 계정 전체 검색을 유지한다. |
| 2026-11-30 | (web 세션 경유, 사용자 결정) 가맹점 계층은 cono > l1 > l2 > l3 > gid > mid. 범위 필터에는 계정 자기 단계와 그 아래만 나온다(예: gid 계정은 gid·mid). 앱은 단계 이름을 해석하지 않고 불투명 값으로만 전달한다. |
| 2026-11-30 | (web 세션 경유, 사용자 결정) 정산내역은 입금일 기준만, 요약 카드 없이 기간 합계만(보류 포함). 선지급 내역 기본 기간은 최근 3개월, 다른 목록은 1주. 영업 계정(vid)에도 범위 필터 [그룹] 탭을 두고 상위 단계에서 [가맹점]으로 바로 건너뛸 수 있다. |
| 2026-11-30 | (web 세션 경유, 사용자 결정) 웹 코드를 사용자가 지정한 GitHub 저장소(`merchant-admin-web`, 공개)에 올린다. 기기 확인·수정 뒤 web 세션이 push. 공개 저장소이므로 push 전 전체 이력의 비밀 값·개인정보 검사가 필요(앱 세션 권고). |
| 2026-11-30 | 선지급 배너는 새 홈 디자인으로 새로 만들고 서버 `prepayAvailable`이 true일 때 보인다. 로그인 공지 팝업의 이미지 폭은 고치지 않는다(공지는 대부분 텍스트). iOS 웹 탭 스와이프 뒤로가기를 켠다(빠르게 넘길 때 잠깐 보이는 흰 바탕은 그대로 둔다). |
| 2026-11-30 | (사용자) 선지급 배너는 모든 계정에 보인다. 가맹점별 사용 여부는 도착 화면에서 SMS 결제 요청과 같은 방식으로 처리한다 (MID 미사용: 이용할 수 없는 가맹점 안내 화면 / 여러 가맹점: 목록에서 숨기지 않고 "미사용" 배지 + 이유 시트). 홈은 Shopify·Stripe·Square·토스페이먼츠 상점관리자처럼 최근 거래를 빼고 "확인할 일"·바로가기 중심으로 바꾼다. 큰 화면(Duo·Fold 펼침)은 대시보드형 화면만 넓을 때 여러 칸, 좁거나 큰 글꼴이면 한 칸 ("모든 화면 한 컬럼" 규칙 수정 허용, 최대 칸 수는 조사로 정함). Android 하단 탭은 NativeTabs 유지, 제공되는 옵션 안에서만 작게. 코드 원칙: 억지 분기 금지, 가독성·실무 표준 우선, Vercel React·Expo·shadcn 스킬 사용. |
| 2026-11-30 | (사용자) 선지급 신청 화면은 추후 만든다(그때까지 앱 "준비 중" 화면 유지). 운영 빌드의 에뮬레이터·시뮬레이터 차단은 보안용으로 유지하고 필요하면 푼다. Android 한글 줄바꿈은 실무 표준 방식으로 맞춘다. |
| 2026-12-01 | (사용자) Android 아이디 칸 한글 키보드는 그대로 둔다(Expo 수정 요청 안 함). 홈 "처리 중인 취소 요청"은 `processing`만 유지. Fold 굵은 글꼴 설정은 끄지 않는다. 로그인·점검·차단 등 로그인 관련 화면도 넓은 창(Fold·Duo 펼침)에서는 좌우 2칸, 폰·큰 글꼴은 한 칸. |
