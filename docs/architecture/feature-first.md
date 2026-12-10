# 구조: 탭/도메인별 모듈 (feature-first)

`users/`, `settings/`처럼 탭/도메인마다 폴더를 두고, 그 안에 api·queries·mutations·화면을 함께 둔다.
(FSD를 검토했으나 탭/도메인별 모듈로 결정했다.)

## 레이아웃

```
src/
  app/                  # Expo Router 라우트 (얇게)
    _layout.tsx, sign-in.tsx, (tabs)/…
  core/                 # 앱 조립
    navigation/app-tabs/   # iOS/Android 공통 NativeTabs
    providers/             # (필요 시) QueryClient, 모달 호스트
  features/
    auth/               # 파일이 많아 하위 영역으로 나눈다. 바깥에서는 index.ts만 본다
      login/ biometric/ password/ step-up/ account/   # 흐름별: 각자 api/ components/ hooks/ model/ mutations/ screens/
      session/          # 세션 store, 로그아웃, 사용자 타입·capability, 기기 정보·비밀키·무결성·푸시
      shared/           # 둘 이상의 영역이 쓰는 인증번호 입력 부품, 폼 상수, 응답 스키마
      index.ts
    <users, settings, …>/
      api/ queries/ mutations/ components/ screens/ model/ index.ts
  shared/               # api client·types, i18n, lib/storage, ui …
```

## 규칙 (ESLint `import/no-restricted-paths`가 강제)

1. `app → core → features → shared` 방향으로만 import.
2. 다른 feature는 `@/features/<name>`(index.ts)로만 import. 내부 파일 deep import 금지.
3. 둘 이상의 feature가 쓰는 코드는 `shared/`로 올린다.
4. route 파일은 `export { XxxScreen as default } from '@/features/xxx'` 수준.

## 앱 feature ↔ 서버 도메인

서버(Spring, `com.app.demo`)는 도메인 패키지 `auth`, `user`, `merchant`, `notice`, `notification`, `appstatus`, `home`과 공통 `support`로 나뉜다.

| 앱 feature | 서버 도메인 | 비고 |
| --- | --- | --- |
| `auth` | `auth` (+ `user`의 기기 등록 `POST /api/devices/me`) | 로그인·OTP·비밀번호·생체·step-up·로그아웃 |
| `notices` | `notice` | |
| `home` | `home` | `GET /api/home/summary` |
| `app-status` | `appstatus` | 서버는 API 없이 필터가 점검(503)·필수 업데이트 오류를 돌려준다 |
| `menu`, `web-tabs`, `settings` | 없음 (클라이언트 전용) | |
| (웹, WebView) | `merchant`, `notification` | 앱 네이티브 feature 없음. 웹이 화면을 그린다 |

규칙: **데이터 계층(`api/`, `model/schemas.ts`)은 서버 도메인을 따르고, 화면(`screens/`, `hooks/`, `components/`)은 feature를 따른다.** 서버 도메인이 바뀌면 api·스키마 위치를 맞추고, 화면 묶음은 사용자 흐름 기준으로 유지한다.

근거(요약): Toss Frontend Fundamentals의 "도메인별 디렉터리"(함께 바뀌는 코드를 같은 디렉터리에), Bulletproof React의 feature 폴더(기능이 api·컴포넌트·훅을 소유), BFF(Backend for Frontend) 관점에서 화면이 쓰는 데이터 경계를 서버 도메인과 맞추면 계약 변경의 영향 범위가 한 폴더로 좁혀진다.

## 근거 (검색 결과, 블로그/강의 수준 — 공식 표준 아님)

- 레이어별(components/screens/hooks) 구조는 작은 앱에 단순하지만, 규모가 커지면 기능 간 경계가 흐려지고 순환 의존이 생긴다는 설명이 반복된다.
- feature-first는 각 기능이 로직·컴포넌트·훅·API를 소유하고, 공용 API client/디자인 시스템/유틸을 `shared`(또는 `core`)에 두는 형태가 흔한 절충안으로 소개된다.
- 어떤 구조든 네이밍 일관성과 UI/비즈니스 로직/API 호출의 분리가 더 중요하다는 점이 공통으로 강조된다.

## 시작 템플릿 잔재

`src/components`, `src/hooks`, `src/constants`와 데모 화면(`(tabs)/index.tsx`, `explore.tsx`)은 레거시다. 실제 화면을 만들면서 `features/`와 `shared/`로 옮기고 `eslint.config.js`의 `LEGACY` 목록에서 지운다.
