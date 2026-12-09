# 사용자 타입 / 계층 구조 설계

## 1. 사용자 타입 정의 (확정, 2026-11-29)

출처: 레거시 MMS 서버의 권한 범위 SQL(계정이 가맹점 원장 `MBS`의 어느 컬럼으로 가맹점을 보는지). **서버 표가 기준**이며 앱은 이 표를 따른다.

| `userType` | 상수 | 역할 | 범위 id | 보이는 가맹점 |
| --- | --- | --- | --- | --- |
| 0 | `CoNo` | 사업자번호 묶음 | `CO_NO` | `MBS.CO_NO` = 자기 사업자번호 |
| 1 | `Mid` | 가맹점 | `MID` | `MBS.MID` = 자기 MID |
| 2 | `Gid` | 가맹점 그룹 | `GID` | `MBS.GID` = 자기 GID |
| 3 | `L3Vid` | 딜러 | `VID` | `MBS.L3_VID` = 자기 VID |
| 4 | `L2Vid` | 대리점 | `VID` | `MBS.L2_VID` = 자기 VID |
| 5 | `L1Vid` | 총판 | `VID` | `MBS.L1_VID` = 자기 VID |
| 9 | `Vgrp` | VID 그룹 | 그룹 VID | `MBS.L1_VID IN (TBSI_GROUP_VID의 VID들)` |
| 10, 그 밖, `null` | — | 역할 없음 | — | 서버가 로그인에서 400 `LOGIN_NOT_ALLOWED` |

- 서버의 `SUCCESS` 응답 `userType`은 항상 0, 1, 2, 3, 4, 5, 9 중 하나다. 그래도 앱은 경계에서 검증해 집합 밖의 값이면 `INVALID_RESPONSE`로 로그인을 진행하지 않는다(`schemas.ts`의 `isUserType`).
- 계층: MID(가맹점) ⊂ GID(가맹점 그룹), 영업 계층은 L1_VID(총판) > L2_VID(대리점) > L3_VID(딜러) > 가맹점, 그 위에 여러 총판을 묶는 VID 그룹. `CO_NO`는 같은 사업자번호를 공유하는 MID들의 묶음이다.
- 상수 이름은 서버 역할 이름(`CO_NO`, `MID`, `GID`, `L3_VID`, `L2_VID`, `L1_VID`, `VGRP`)을 따른다. 한글 역할명은 주석에만 둔다.

### 이전 정의와의 차이

2026-10에는 레거시 앱의 화면 필터 설정(아래 2절)을 타입 정의로 읽어 `2=L3Vid, 3=L2Vid, 4=L1Vid, 5=Vid, 9=Vgid`로 두었다. 그 설정은 "어느 레벨부터 좁힐 수 있는가"이지 계정 종류가 아니었다. 값 → 이름이 바뀌었다:

| 값 | 이전 이름 | 새 이름 |
| --- | --- | --- |
| 0 | `BizGroup` | `CoNo` |
| 1 | `Mid` | `Mid` |
| 2 | `L3Vid` | `Gid` |
| 3 | `L2Vid` | `L3Vid` |
| 4 | `L1Vid` | `L2Vid` |
| 5 | `Vid` | `L1Vid` |
| 9 | `Vgid` | `Vgrp` |

같은 이름(`L3Vid` 등)이 다른 값을 가리키게 됐으므로, 옛 문서·대화의 `L3Vid`는 값을 보고 다시 읽는다.

## 2. 레거시 앱의 계층 필터 설정 (좁히기 설정, 타입 정의 아님)

레거시 앱 `useVgrpFilter.js`의 `USR_TYPE_CONFIG`는 타입 값마다 필터의 시작 레벨과 레벨 목록을 가진다. 시작 레벨은 계정 자기 레벨(고정)이고, 그 아래 레벨부터 사용자가 좁힌다.

| `userType` | 시작 / 레벨 | 좁힐 수 있는 레벨 |
| --- | --- | --- |
| 9 `Vgrp` | `l1` / l1, l2, l3, mid | 그룹 안 총판 → 대리점 → 딜러 → 가맹점 |
| 5 `L1Vid` | `l1` / l1, l2, l3, mid | 대리점 → 딜러 → 가맹점 |
| 4 `L2Vid` | `l2` / l2, l3, mid | 딜러 → 가맹점 |
| 3 `L3Vid` | `l3` / l3, mid | 가맹점 |
| 2 `Gid` | `gid` / gid, mid | 가맹점 |
| 1 `Mid` | `mid` / mid (필터 UI 숨김) | — |
| 0 `CoNo` | `mid` / mid | 가맹점 |

- 5와 9의 설정이 같은 것은 둘 다 L1부터 시작하기 때문이다. 9는 L1이 여럿일 수 있어 L1도 고르고, 5는 자기 L1 하나다(레거시 UI는 둘을 구분하지 않았다).
- 계층 조회는 `GET v2/mobile/hierarchy?level=&parentId=`, 가맹점 조회는 `GET v2/mobile/merchants?level=&parentId=`. 레벨은 `l1`, `l2`, `l3`, `gid`이고 가맹점은 `mid`.
- 필터 결과는 `{l1Vid, l2Vid, l3Vid, gid, mid}`(기본값 빈 문자열)로 `transactions/list`, `transactions/sum`, `transactions/fail-history`, `store/list`, `deposits/list`, `deposits/sum`의 **쿼리스트링**에 붙는다.
- `selectTypeByReduxHandler`(타입 → `gvid/vid/l1vid/…` 키)는 호출처가 없는 죽은 코드라 근거로 쓰지 않는다.
- 새 앱에서 필터가 필요해지면 이 설정을 `Record<UserType, …>`로 옮긴다(아직 미구현):

```ts
const DRILL_DOWN: Record<UserType, { initial: Level; levels: readonly Level[] }> = {
  [UserType.Vgrp]: { initial: 'l1', levels: ['l1', 'l2', 'l3', 'mid'] },
  [UserType.L1Vid]: { initial: 'l1', levels: ['l1', 'l2', 'l3', 'mid'] },
  [UserType.L2Vid]: { initial: 'l2', levels: ['l2', 'l3', 'mid'] },
  [UserType.L3Vid]: { initial: 'l3', levels: ['l3', 'mid'] },
  [UserType.Gid]: { initial: 'gid', levels: ['gid', 'mid'] },
  [UserType.Mid]: { initial: 'mid', levels: ['mid'] },
  [UserType.CoNo]: { initial: 'mid', levels: ['mid'] },
};
```

**레거시의 보안 약점 (새 앱에서 계승하지 않는다)**
- SMS 결제 등 일부 요청 본문에 `usrType`, `usrTypeId`(자기 id)를 **클라이언트가 직접 보낸다.** 변조 가능하다. 새 앱은 타입/권한/소유 id를 요청에 실어 보내지 않고 서버가 토큰으로 판단한다.
- 필터 id는 평범한 쿼리 파라미터다. 서버가 토큰 대비 소유 범위를 검증해야 한다 (서버 쪽 확인 필요).
- 일부 라우팅이 `usr_type`이 truthy인지만 검사한다 (숫자 `0`이면 실패).

## 3. 매직넘버 금지: 상수로 읽기

숫자는 `features/auth/session/model/user-type.ts`의 `UserType`(`as const` 객체 + 유니온 타입)에만 있다.

- 로그인 응답은 경계에서 한 번만 검증한다: 응답 스키마(`features/auth/shared/model/schemas.ts`)가 `isUserType`으로 숫자 값만 받고, 집합 밖의 값은 응답 검증 실패(`INVALID_RESPONSE`)로 로그인을 진행하지 않는다.
- `useSession()`이 `userType: UserType | null`을 돌려준다. `0`이 유효한 값이라 로그인 여부는 `!== null`로 본다.
- 값에 따른 분기는 `features/auth/session/model/capabilities.ts`의 `Record<UserType, Capabilities>` 한 곳에서 capability로 바꾸고, 화면은 `useCapabilities()`만 읽는다. 새 타입이 생기면 맵을 채우기 전까지 컴파일 오류가 난다.

```ts
if (userType === UserType.Mid) { … }  // O: 상수 비교 (capability 맵 안에서만)
if (userType === 1) { … }             // X: 매직넘버
```

현재 capability 값은 `home-menu.md`의 "capability 현재 값".

## 4. 사용자 타입별 UI를 나누는 방식

- 역할 비교 대신 capability로 화면 요소를 제어한다. 화면은 하나로 두고 요소/라우트를 게이트한다.
- 파일 확장자(`.type1.tsx`)로 나누지 않는다. 확장자는 플랫폼 단위 번들 시점 규칙이고 타입은 런타임 값이다.
- 레이아웃이 실제로 다른 화면만 `variant → 컴포넌트` 맵으로 선택한다.
- 탭/메뉴는 capability로 정하고 로그인 세션 동안 바뀌지 않게 한다.
- 클라이언트 검사는 보안 경계가 아니다. 서버가 토큰으로 범위를 정한다.
- WebView 화면의 타입별 분기는 웹 쪽이 서버 응답으로 처리한다.

레거시 앱이 값에 따라 달리하던 것: 1은 필터 UI 숨김·조회기간 제한 없음, 그 외는 계층 필터와 7일 기간 제한(최대 31일), 0은 `*ByGroupCoNo` 화면 세트와 MID 정보 노출, 1·0만 수기결제/SMS/선결제 노출, 1이 아닌 타입은 매출 순위/결제유형 차트 노출.

## 5. 미정 (사용자 확인 필요)

1. **가맹점 그룹(2 `Gid`)의 capability.** 지금은 레거시 앱의 값 2 동작(결제 없음, gid → mid 필터, 가맹점 목록)과 우대사업자 조회 노출을 그대로 둔다. GID는 영업 계층이 아니라 가맹점 묶음이므로 `CoNo`처럼 결제 진입점을 열어야 하는지, 우대사업자 조회가 맞는지 확인이 필요하다.
2. `CoNo`(여러 가맹점)의 결제 진입점에서 어느 MID로 결제하는지(가맹점 선택 UI 필요 여부).
3. VID가 직접 소유한 MID(L3 없음)를 필터에서 어떻게 조회하는가? (`merchants`는 `level=l3` + 부모 id로만 조회)
4. 서버 플래그(수기결제/SMS/선결제/정산주기)는 로그인 응답으로만 오는가?
5. 타입 0 전용 화면 세트(`*ByGroupCoNo`)가 새 앱에도 필요한가, WebView로 가는가?
