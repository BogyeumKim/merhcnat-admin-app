---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# 사용자 타입별 UI 규칙

근거와 조사: `docs/architecture/user-types.md`

사용자 타입(서버 로그인 응답 `userType`, 레거시 `USR_TYPE`): 서버 권한 범위 표가 기준이다(2026-11-29 확정). `0` `CoNo`(사업자번호 묶음) · `1` `Mid`(가맹점) · `2` `Gid`(가맹점 그룹) · `3` `L3Vid`(딜러) · `4` `L2Vid`(대리점) · `5` `L1Vid`(총판) · `9` `Vgrp`(VID 그룹). `10`·그 밖·`null`은 서버가 로그인에서 400 `LOGIN_NOT_ALLOWED`로 막는다. 레거시 앱의 필터 설정(`USR_TYPE_CONFIG`)은 "어느 레벨부터 좁히는가"이지 타입 정의가 아니다. 상수 이름은 서버 역할 이름 기준이고 한글 역할명은 주석에만 쓴다 — 상세 `docs/architecture/user-types.md`.

- **컴포넌트에서 `userType === 1` 같은 비교를 쓰지 않는다.** 타입은 로그인 직후 **한 번만** 파싱(`string | number` → 유니온)하고, 화면은 capability(`canManualPay`, `showHierarchyFilter` …)만 읽는다.
- 타입별 차이는 `features/auth/session/model/`의 `타입 → capability` 맵 한 곳에서 정의한다. 서버가 내려주는 가맹점별 플래그(수기결제/SMS/선결제 등)는 같은 capability에 합친다.
- **파일 확장자로 나누지 않는다** (`.type1.tsx` 같은 방식). 확장자 해석은 플랫폼(ios/android) 단위의 번들 시점 규칙이고, 사용자 타입은 런타임 값이다.
- 레이아웃이 실제로 다른 화면만 변형 컴포넌트를 두고 `variant → 컴포넌트` 맵으로 선택한다. 나머지는 하나의 화면에서 capability로 요소를 켜고 끈다.
- 탭/메뉴 구성은 capability로 결정한다. 로그인 세션 동안 바뀌지 않으므로 네비게이터가 마운트되기 전에 확정한다.
- 클라이언트의 타입/권한 검사는 **보안 경계가 아니다.** 데이터 범위는 서버가 토큰으로 결정한다. 요청 payload의 타입 값을 서버가 신뢰하게 만들지 않는다.
- 허용 목록 밖의 값은 `null`로 파싱하고 로그인을 진행하지 않는다. 임의로 가장 가까운 타입으로 취급하지 않는다. `0`은 정상 값이므로 truthy 검사(`if (userType)`)를 쓰지 말고 `null` 여부로 판단한다 (레거시의 버그 위험).
- **매직넘버 금지.** `userType === 1`, `case 2:`처럼 숫자를 쓰지 않는다. 숫자는 `features/auth/session/model/user-type.ts`의 `UserType` 상수 객체(`as const`, 서버 역할 이름 기반: `CoNo`, `Mid`, `Gid`, `L3Vid`, `L2Vid`, `L1Vid`, `Vgrp`)에만 있다. `useSession()`은 `userType: UserType`을 돌려준다. 타입별 설정은 `Record<UserType, …>`로 써서 누락을 컴파일 에러로 잡는다.
- 요청 본문/쿼리에 사용자 타입이나 자기 소유 id(`usrType`, `usrTypeId` 등)를 실어 보내지 않는다 (레거시의 변조 가능 패턴). 서버가 토큰으로 판단한다.
