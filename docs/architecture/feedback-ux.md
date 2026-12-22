# 폼 · 오류 표시 · 토스트

로그인 화면에서 구현했고 이후 모든 폼의 기준이다. 근거는 웹 조사(블로그/튜토리얼 수준, 여러 곳이 같은 내용), 설치된 패키지 소스, Expo 문서다. **기기에서 실행해 확인한 것은 없다.**

## 1. 폼: react-hook-form을 쓴다

- Expo에서도 react-hook-form(RHF) + zod 조합이 2026년 튜토리얼에서 여전히 표준으로 소개된다 (네이티브 입력은 `Controller`로 연결). TanStack Form 같은 대안과의 비교는 조사에서 찾지 못했다.
- 설치: `react-hook-form`, `@hookform/resolvers`. **resolvers는 5.x로 고정**했다 (6.x는 선택적 peer(`@typeschema/*`, `effect@4`)가 설치 트리의 `effect@3`과 충돌해 `npm install`이 실패). 5.x는 zod 4를 지원하고, 런타임에서 검증 메시지/trim 동작을 확인했다.
- **네이티브 입력과의 연결 방식**
  - `@expo/ui` `TextInput`은 `value`에 문자열이 아니라 네이티브 상태를 받는다. RHF 값은 `onChangeText={field.onChange}`로만 받고, 필드는 자기 텍스트를 직접 유지한다 (`value` 미전달).
  - 지울 때는 `resetField()` + `TextInputRef.clear()`.
  - 검증 실패 시 RHF가 첫 오류 필드에 포커스를 주도록 `field.ref`를 `TextInputRef`에 연결한다 (`focus()` 필요. 리뷰 에이전트가 소스로 확인 중).
  - 비용: `Controller`가 입력마다 해당 필드 컴포넌트를 다시 렌더한다. 필드 2개짜리 폼에서는 무시할 수준이고 네이티브 속성은 바뀌지 않는다.
- 검증 메시지는 문장이 아니라 **코드**다 (`USER_ID_REQUIRED` 등). zod 스키마가 코드를 내고 UI가 `validation.<code>`로 번역한다 (ko/en). 허용 코드는 `shared/forms/validation.ts`.
- 전송 중 이중 제출은 `inFlight` 가드와 `pending`으로 막는다 (RHF는 `handleSubmit` 중복 호출을 막지 않는다).

## 2. 오류는 종류에 따라 다르게 보여준다

조사 결과(secondary 자료, 여러 글이 일치): 로그인 실패를 토스트로만 띄우면 사용자가 놓쳐 이유를 모른다. 필드 문제는 필드 옆, 확인이 필요한 오류는 지속되는 인라인/알림, 토스트는 자동으로 사라지는 저강도 알림(성공 확인, 일시적 시스템 상태)에 맞다. 라이브 영역/낭독이 필요하고, 자동으로 사라지는 메시지는 WCAG 2.2.1(시간 조절)을 고려해야 한다 (후자는 2차 해석, WCAG 원문 미확인).

| 상황 | 표시 | 이유 |
| --- | --- | --- |
| 입력 검증(빈 값, 6자리 아님) | **필드 아래 인라인** + 필드 테두리 강조 | 어느 필드인지 바로 보임 |
| 아이디/비밀번호 불일치, 계정 유형 불가 | **폼 상단 `FormAlert`(지속)** | 읽고 행동해야 함. 계정 존재 여부를 드러내지 않는 한 문장 |
| 인증 코드 오류/만료/잠금 | **코드 필드 아래 인라인** (입력을 고치면 사라짐) | 필드 문제 |
| 요청이 너무 많음(`TOO_MANY_REQUESTS`) | **인라인(지속)** | 사용자가 기다렸다가 다시 시도해야 하므로 6초 토스트로는 부족 |
| 네트워크 끊김, 타임아웃, 알 수 없는 오류 | **토스트(오류)** | 입력과 무관하고 바로 다시 시도할 수 있는 일시적 상태 |
| 코드 전송 성공 | **토스트(성공)** | 저강도 확인 |
| 점검 | 점검 화면 | 기간 안내가 필요한 상태 |

- 분류는 `shared/api/error-presentation.ts`의 `Record<ErrorCode, 'inline' | 'toast' | 'maintenance'>`가 한 곳에서 정한다. 새 오류 코드를 추가하면 분류하기 전까지 **컴파일 오류**다.
- **서버가 거부한 입력란 오류는 RHF `setError`에 넣지 않는다.** `setError`는 `isValid`를 false로 만들어(RHF 7.91 소스) 그 칸을 고치기 전까지 버튼이 막힌다. 서버 판정은 클라이언트 검증이 아니므로 다시 제출을 막지 않는다: 화면 훅의 별도 state에 `{ field, code }`로 두고, 칸 아래에는 클라이언트 검증 오류가 먼저, 없으면 서버 오류를 보인다. 그 칸을 고치거나 다시 제출하면(`onMutate`) 지운다. 예: 비밀번호 변경의 `CURRENT_PASSWORD_INVALID`(`use-password-change`). 버튼은 클라이언트 검증(필수, 규칙, 확인 일치)만으로 정한다.
- 비밀번호 변경의 `CURRENT_PASSWORD_INVALID`는 현재 비밀번호 값을 **지우지 않는다**(로그인 `INVALID_CREDENTIALS`와 다름): 새 비밀번호·확인까지 채운 긴 폼이라 오타 한 글자만 고치거나 같은 값으로 바로 다시 제출할 수 있게 둔다. 지우면 필수 검증 때문에 버튼이 다시 막혀 "다시 누를 수 있게"와 충돌한다. 로그인은 두 칸짜리라 비밀번호만 지우고 다시 입력받는다.
- 인라인 오류는 `useAnnounce`로 VoiceOver/TalkBack에 낭독하고, 토스트도 `AccessibilityInfo.announceForAccessibility`를 같이 호출한다 (라이브러리 자체 낭독 여부는 미확인).
- **브랜드 빨강과 오류 빨강이 가깝다.** 오류는 색만으로 표시하지 않는다: 테두리 + 옅은 배경의 `FormAlert`, 두꺼운 필드 테두리, 메시지 문장. 오류색은 브랜드 액션색과 다른 명도(라이트 `#B42318`, 다크 `#FF8A80`)를 쓴다.

### 로그인 중 계정 상태 오류: 세션 종료 (2026-11-29)

- 로그인 중 받은 400 `ACCOUNT_LOCKED`·`ACCOUNT_SUSPENDED`(쿼리·mutation 모두, 대표적으로 설정 > 비밀번호 변경의 5번째 틀린 현재 비밀번호)는 세션을 끝낸다. 이전에는 탭 위에 안내만 띄우고 토큰을 유지했다.
- 처리 한 곳: `core/navigation/route-blocking-error.ts`. 점검·업데이트와 같은 순서다: 표시 값을 `holdBlockingPayload`로 넘기고, 열린 시트·화면을 닫고(`dismissAll`, 닫을 화면이 있을 때만: 없으면 `POP_TO_TOP` 미처리 경고) 스택을 안내 화면 하나로 바꾼 뒤(`replace`) `signOutLocally()`("로그아웃했어요" 안내 없음). 안내 라우트는 `Stack.Protected` 밖이라 로그인 중에도 등록되어 있고, 로그인 후 화면 그룹이 지워질 때 포커스가 이미 안내에 있다.
- 안내의 [로그인 화면으로]·Android 뒤로가기는 아래 화면이 없으므로 `replace('/sign-in')`(`returnToSignIn`): 로그인 폼은 새로 마운트되어 빈 칸. 아래 "계정 안내 표시와 뒤로가기" 참고.
- 처음 구현(로그아웃 → 화면 그룹이 바뀐 뒤 effect에서 `replace('/sign-in')` + `push(안내)`, 스택 [로그인, 안내])은 Galaxy Fold 실서버에서 렌더 오류 "Cannot read property 'pathname' of null"(`router.push`), 처리되지 않은 `REMOVE_ROUTES` 경고, 검은 화면 깜빡임을 내고 안내 없이 빈 로그인 폼만 남았다. 로그아웃 뒤에 이동을 다시 쌓지 않는다.

### 계정 안내 표시와 뒤로가기 (2026-11-29, A안)

- 잠김·정지 안내는 `presentation: 'card'`(일반 스택 화면, 헤더 없음, `gestureEnabled: true`, `core/navigation/root-stack.tsx` `ACCOUNT_NOTICE`). iOS/Android 모두 창 전체를 덮어 점검·업데이트 화면(`fullScreenModal`)과 같은 모양이다. 이전 iOS `modal`(page sheet)은 그래버 없이 스와이프를 막아 HIG Sheets("Support swiping to dismiss a sheet", "Include a grabber in a resizable sheet")와 어긋났다. `fullScreenModal`은 iOS에서 스와이프로 닫히지 않아 미채택.
- 계정 단위 안내라 막지 않는다(HIG Modality "Always give people an obvious way to dismiss"). 점검·업데이트는 앱 단위(서버 전체가 막힘)라 계속 막는다(`useBlockBackButton(true, 'exit')`).

| 동작 | 로그인 전 잠김·정지 (스택 [로그인, 안내]) | 로그인 중 잠김·정지 (스택 [안내]) |
|---|---|---|
| [로그인 화면으로] | `dismissTo('/sign-in')`: 아이디·비밀번호 유지 | `replace('/sign-in')`: 빈 폼 |
| Android 뒤로가기 | 같음(`useAccountNoticeActions`의 `hardwareBackPress`) | 같음(앱 종료 아님) |
| iOS 뒤로 스와이프 | 네이티브 pop: 값 유지 | 없음(아래 화면 없음), 버튼으로 이동 |

- 두 경로 모두 `navigateOnce`(연타 잠금)와 `authFlowActions().clear()`를 거친다. 점검 화면의 [로그인 화면으로]도 같은 `shared/lib/return-to-sign-in.ts`.
- 설정 > 비밀번호 변경의 400 `LOGIN_NOT_ALLOWED`는 차단 화면이 없는 코드라 기존 세션 종료 안내를 쓴다: `use-change-password`가 `signOutLocally('notAllowed')`, 로그인 화면이 폼 대신 `SessionEndedNotice`(정지 아이콘, "로그인 권한이 없어 로그아웃했어요", 고객센터 버튼 + [로그인 화면으로])를 그린다. 화면 콜백(인라인 오류)에는 알리지 않는다. 로그인 화면의 `LOGIN_NOT_ALLOWED`는 인라인 그대로.

### 차단 화면과 딥링크 (2026-11-29)

- 차단 화면(`maintenance`, `update-required`, `insecure-device`, `usb-debugging`, `account-locked`, `account-suspended`)은 인증 가드 밖이라 URL로 열 수 있다. 그래서 두 겹으로 막는다.
- **외부 링크 허용 목록**(`src/app/+native-intent.ts` → `core/navigation/native-intent.ts` `redirectSystemPath`): 앱 실행 URL과 실행 중 들어온 링크를 모두 거른다. 허용 목록에 있으면 다시 만든 경로(쿼리 제거)로, 없으면 실행 URL은 `/`, 실행 중이면 이동하지 않는다(`null`). 로그인 전에는 허용 목록 링크도 막는다(실행 URL은 `/`, 실행 중이면 `null`): 가드 화면으로 push하면 가드가 로그인 화면으로 바꿔, 보안 위험 기기 같은 차단 화면 위에 쓸 수 있는 로그인 화면이 올라왔다(2026-12-13 보안 점검 L1, `__tests__/bridge.test.ts`).
  - 운영: `/`, `/menu`, `/stores`, `/transactions`, `/settings`(모두 로그인 가드 안, URL 값을 화면에 쓰지 않음). 앱이 공식 지원하는 딥링크는 아직 없다(이전 앱도 없음).
  - 개발(`__DEV__`)만 추가: `/settings-password`, `/feature/<id>`(쿼리 유지). 기기에서 화면을 바로 열어 보는 용도이며 운영 번들에서는 막힌다. `/login-help`는 2026-11-29 제외: 콜드 스타트로 열면 시트가 스택의 첫 화면이 되어 X·스와이프로 닫히지 않았다. form sheet 라우트는 개발 경로에도 넣지 않는다.
  - 개발에서도 열지 않음: 차단 화면, `verify`, `temp-password`, `notice-popup`, `notice-required`. 차단 화면 확인은 mock 시나리오(`login-ui.md`)로 한다.
  - 거부 목록이 아니라 허용 목록: 새 라우트가 생겨도 기본값이 막힘. 새 딥링크를 지원하려면 `PUBLIC_PATHS`에 넣고 여기와 `docs/decisions.md`에 적는다.
- **표시 값은 URL이 아니라 메모리**: `routeBlockingError`가 이동 직전에 서버 값(`userIdMasked`, `lockedAt`, `startedAt`/`endsAt`, `minAppVersion`)을 `shared/model/blocking-payload.ts`(모듈 변수, 영속 저장 없음)에 넣고, 경로에는 파라미터를 싣지 않는다(`shared/api/blocking-error-route.ts`). 화면은 마운트 때 `useBlockingPayload(kind)`로 한 번 읽는다. 값이 없으면(내부 이동이 아님) 아무것도 그리지 않고 `blockingFallbackHref()`(비로그인 `/sign-in`, 로그인 `/`)로 `Redirect`한다.

## 3. 토스트: sonner-native

**선택 근거**
- `@expo/ui`에는 토스트가 없다: Jetpack Compose에 `Snackbar`(Android 전용)만 있고 iOS/universal 토스트는 없다 (`list-components` 확인).
- 비교(2026 가이드와 라이브러리 소스):

| 라이브러리 | 특징 |
| --- | --- |
| `sonner-native` | JS 뷰. 겹쳐 쌓기(stack), 스와이프 닫기, `id`로 갱신, `visibleToasts`. Reanimated/gesture-handler 필요 |
| `react-native-toast-message` | JS 뷰, 완전 커스텀(스타일을 직접), 순수 JS라 Expo Go에서도 동작. 한 가이드는 "특별한 의견이 없으면 기본 선택"이라 소개 |
| `burnt` | 네이티브 토스트(iOS SPIndicator/AlertKit, Android ToastAndroid). 스타일 거의 불가, 겹침/갱신 없음, 개발 빌드 필요 |

- 이 프로젝트는 이미 Reanimated 4.7, gesture-handler 3.3, screens 4.30, safe-area, worklets 0.13을 갖췄고 sonner-native 0.28.0(2026-12-13 업그레이드: 0.27.0은 Reanimated 훅에 의존성 배열을 넘겨 네이티브에서 "Dependencies should only be used on the web" 경고가 났다)의 peer 요건(Reanimated ≥ 4.1, gesture-handler ≥ 2.28, screens ≥ 4.16, worklets ≥ 0.6.1, svg ≥ 15.12)을 만족한다. 추가 설치는 `react-native-svg`뿐이다. 최근 Expo SDK 57 + Reanimated 4 스택에서 선택한 사례가 있다(GitHub 이슈, 2차 출처).
- gesture-handler 3.x에서도 sonner-native가 쓰는 `Gesture.Pan()/Tap()/Race()`는 `Gesture`로 export된다 (레거시 빌더 API, 설치본 확인). 실제 동작은 기기 확인 필요.
- 라이브러리 README는 "Reanimated 3"이라고 적지만 peer 의존성은 `^4.1.1`이다 (README가 오래됨).
- 교체 가능성: 앱 코드는 `sonner-native`를 직접 import하지 않고 `shared/ui/toast.ts`(`showErrorToast`/`showSuccessToast`)만 쓴다.

**쌓이는 방식 (사용자 요구: 여러 번 눌러도 예쁘게)**
- 같은 `id`로 다시 호출하면 새 토스트를 쌓지 않고 **기존 토스트를 갱신하고 흔들어서**(`autoWiggleOnUpdate="always"`) "다시 실패했다"를 알린다. 오류 토스트의 `id`는 `error:<code>`라서, 같은 실패를 열 번 눌러도 토스트 하나가 갱신된다.
- 서로 다른 오류는 다른 `id`라서 쌓인다. 동시에 최대 3개(`visibleToasts`).
- 위치는 위쪽 중앙: 키보드와 탭바를 피한다. 닫기 버튼 포함, 오류는 6초.
- 마운트: 루트 `GestureHandlerRootView` 안, 네비게이터 뒤 (`core/providers/app-providers.tsx`의 `ToastHost`).

### 상태 그림과 움직임 (2026-12-23)

- 차단·오류·안내 화면과 시트는 같은 배치다: 상태 그림(`StatusHeader`) → 제목 → 이유 한 줄 → 다음 행동. 색조는 뜻으로 고르고(`login-ui.md` 차단 화면) 빨강만으로 상태를 알리지 않는다.
- WebView 탭의 실패 화면(`web-screen-status.tsx`)도 같은 그림이다: 네트워크 오류는 오프라인, 서버 오류는 점검 아이콘.
- 그림은 처음 나타날 때 한 번만 움직인다(240ms, 표시는 200ms). 생체 인증은 iOS SF Symbols bounce 한 번(`effect-icon.ios.tsx`). 둘 다 "동작 줄이기"면 움직이지 않고 반복·진동은 없다.

## 4. 미확인 (기기/후속 확인)

- 비밀번호 초기화 시 네이티브 `clear()`가 `onChangeText('')`를 발생시키면 RHF 재검증 오류가 잠깐 보일 수 있다 (`clear()` 후 `resetField`로 완화, 기기 확인 필요).
- 인증 코드가 서버에서 거부된 뒤 6자리를 지울지(친절하지만 `clear()`가 오류 문구도 지울 수 있음): 제품 결정 + 기기 확인.
- 토스트 낭독이 라이브러리의 `aria-live`와 `announceForAccessibility`로 두 번 나올 수 있음 (Android).
- 시스템 글꼴 최대에서 토스트 줄바꿈/크기 (`allowFontScaling` 옵션이 있음), 토스트의 VoiceOver/TalkBack 낭독.
- iOS에서 토스트가 네이티브 스택/시트 위에 올라오는지(`fullWindowOverlay`), 키보드 위에 가려지지 않는지.
- RHF가 검증 실패 시 `TextInputRef`에 호출하는 메서드와 포커스 동작.

## 5. 참고

- https://react-hook-form.com/get-started (네이티브 입력은 `Controller`)
- https://github.com/gunnartorfis/sonner-native 와 `node_modules/sonner-native/src/*`
- 오류 UX 글들은 secondary 자료다: 인라인/지속 오류 vs 토스트, 라이브 영역 낭독.
