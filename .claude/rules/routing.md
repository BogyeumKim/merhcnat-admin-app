---
paths:
  - "src/app/**"
---

# Expo Router 규칙 (SDK 58)

- `src/app/`의 모든 파일은 화면이다. 컴포넌트·훅·유틸은 `src/app/` 밖에 둔다.
- `Link`, `router`, `useLocalSearchParams`는 `expo-router`에서 import. typed routes가 켜져 있으므로 `href` 타입을 만족시킨다.
- 탭은 `NativeTabs`, 헤더/툴바는 `Stack`(`Stack.Toolbar`는 `@expo/ui` peer 필요), 모달/시트는 router의 form sheet 또는 `@expo/ui` `BottomSheet`.
- `expo-router/react-navigation` 및 포크된 React Navigation API에 의존하는 커스텀 navigator를 새로 만들지 않는다. 필요하면 `extendRouter` / `integrateWithRouter`.
- safe area는 `react-native-safe-area-context`.
- 비활성 화면 상태를 보존하려면 `activityEnabled` / `NavigationAwareActivity`를 사용한다.
- 화면 단위 에러 처리는 `unstable_screenErrorBoundary`.

## 인증 라우트 보호

- 로그인/비로그인 화면 분기는 `Stack.Protected guard`로 한다 (`src/core/navigation/root-stack.tsx`의 `RootNavigator`, 라우트 파일 `src/app/_layout.tsx`는 얇게 조립만). 훅에서 `router.replace`로 리다이렉트하는 방식은 쓰지 않는다 (깜빡임/경쟁 상태).
- 세션 상태는 `features/auth`의 `useSession()`(zustand, 메모리 전용). 토큰은 저장하지 않는다 (`.claude/rules/auth-jwt.md`).
- 보호할 화면은 `(tabs)` 같은 그룹 단위로 `Stack.Protected guard={isSignedIn}` 안에 선언한다. 비로그인 화면(`sign-in`)은 `guard={!isSignedIn}` (`isSignedIn` = `userType !== null`).
- 로그인 완료는 `completeSignIn(userType)`, 로그아웃은 `signOutLocally()`만 쓴다.
- 루트 스택 anchor는 `sign-in`(`src/app/_layout.tsx` `unstable_settings`): 로그아웃 상태로 시작할 때 막힌 `(tabs)` 대신 갈 화면이다. 없으면 Expo Router가 파일 순서상 첫 화면(`verify` 시트)을 스택 첫 화면(카드)으로 띄웠다. anchor는 콜드 스타트·딥링크에만 쓰인다.
- 알려진 개발 경고(그대로 둔다, 2026-12-13 결정): 인증번호 로그인이 끝날 때 `Route "verify" uses presentation "formSheet" but is the first screen in its native stack…`가 실행마다 한 번 뜬다. expo-router 58.0.34가 가드가 바뀌면 포커스된 `verify`만 남기고 나머지를 지운 뒤(`REMOVE_ROUTES`) 대체 화면 `(tabs)`로 바꾸는(`GuardFallbackReplace`) 한 렌더 사이의 상태다. 개발 전용이고 사용자 동작은 같다. 시트를 먼저 닫으면 경고는 사라지지만 화면 전환이 바뀌고, LogBox 필터는 억제라 쓰지 않는다.

## 딥링크 (외부 링크)

- 외부 링크는 `src/app/+native-intent.ts`(로직 `core/navigation/native-intent.ts`)의 **허용 목록**만 연다. 목록 밖은 실행 URL이면 `/`, 실행 중이면 무시. 차단 화면·인증 흐름 내부(`verify`, `temp-password`, `login-help`)·공지는 운영에서 절대 열지 않는다. 개발 전용 경로는 `__DEV__`에서만(`DEV_PATHS`). form sheet 라우트(`login-help` 등)는 개발 경로에도 넣지 않는다: 콜드 스타트로 열면 시트가 스택의 첫 화면이 되어 닫히지 않는다. 새 딥링크를 추가하면 `docs/architecture/feedback-ux.md`와 `docs/decisions.md`에 적는다.
- 차단 화면은 딥링크로 열리지 않고, 표시 값은 URL이 아니라 메모리 store(`shared/model/blocking-payload.ts`)에서 읽는다. URL 파라미터는 공격자가 조작할 수 있으므로 화면에 그대로 보여줄 값을 파라미터로 넘기지 않는다.

## import 경로 (expo-router skill 기준, SDK 58 설치본으로 확인)

- `Stack`은 `expo-router/stack`, `ThemeProvider`/`DarkTheme`/`DefaultTheme`는 `expo-router/react-navigation`에서 import한다. `@react-navigation/*`를 직접 import하지 않는다.
- 플랫폼 분기는 `Platform.OS`가 아니라 `process.env.EXPO_OS`.
- Context는 `useContext`가 아니라 `React.use`.
