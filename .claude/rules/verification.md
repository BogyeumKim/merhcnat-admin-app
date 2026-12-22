# 작업 검증 규칙

작업 완료를 선언하기 전에:

1. `npx tsc --noEmit`
2. `npx expo lint`, `npm run check:compiler`(React Compiler bail-out: lint 프리셋이 켜지 않는 `todo`류까지 잡는다), `npm test`(Jest, `jest-expo` 프리셋. 검사는 루트 `__tests__/<영역>.test.ts`: `dates`(홈 날짜 경계), `home-charts`(홈 막대·비율·요일 띠·줄인 금액: 빈 값·모두 0·음수), `bridge`(브리지 `nav.openTab`·`error.report`·푸시 `data.path`, 웹 출처·외부 링크·WebView 밖으로 여는 주소 공격 입력 표), `auth-cancel`(화면을 떠난 뒤 늦게 온 로그인 응답 폐기), `jws`(생체 로그인 JWS), `versions`(필수 업데이트 버전 비교), `inputs`(인증번호 입력 정리), `layout`(화면 셸 좌우 패딩 `sidePadding`), `notice-layout`(공지 사진 폭·페이지 높이), `sentry`(Sentry 서버 traceId 형식·이벤트 분류·전송 전 정리), `analytics`(화면 이름 도출·`analyticsId` 검증·계정 구분값 해시 대기/늦은 결과 폐기), `session-end`(401 코드 → 로그아웃 안내 이유), `integrity`(Play Integrity `requestHash` 테스트 벡터·준비 캐시·제공자 만료 재준비, iOS App Attest 키 등록·저장·재등록·없는 키 복구), `device-security`(USB 디버깅 차단: 릴리스만·함수 없음/오류 허용)). 릴리스 동작(`__DEV__ = false`)과 더미 환경 변수는 `jest.setup.ts`, 네이티브 모듈 가짜는 `jest.mock`. 상세 `docs/architecture/storage-env-testing.md`
3. 의존성을 건드렸다면 `npx expo-doctor`
4. UI 변경은 가능하면 실제로 실행해 확인한다 (`npx expo start`, 로컬 prebuild 빌드(`expo run:ios` / `run:android`)를 시뮬레이터나 기기에서). 확인하지 못했으면 확인하지 못했다고 보고한다.

실패한 검사는 출력과 함께 그대로 보고한다. 건너뛴 단계가 있으면 명시한다.

## 앱 실행 검증 (`@expo/agent-cli`, 실험)

- 실행 전 `npx @expo/agent-cli status`로 재빌드 필요 여부를 확인한다 (`expo go compatible`은 패키지 호환성일 뿐, 스토어 Expo Go의 SDK 58 지원을 뜻하지 않는다. 로컬 prebuild 빌드 필요) (JS만 변경이면 reload, 네이티브 변경이면 rebuild).
- 부팅 확인: `npx @expo/agent-cli smoke` (dev + 스크린샷 + 종료). 개발 서버 로그는 `dev:logs`, 중지는 `dev:stop`.
- `dev`는 터미널을 점유하므로 `dev --detach`를 사용한다. 계획만 보려면 `dev --plan --ios --json`.
- 서버/프로세스 상태는 `npx expo command:ps`, `command:events`.
- 실험 기능이라 명령이 바뀔 수 있다. 실패하면 출력 그대로 보고하고 `npx expo start`로 대체한다.
