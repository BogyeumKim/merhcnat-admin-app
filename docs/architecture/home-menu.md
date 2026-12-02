# 홈 / 전체메뉴 / 탭 구성

레거시(`mms-mobile`)는 홈에 카드·차트·배너를 길게 늘어놓고 타입별 분기를 화면마다 했다. 새 앱은 **카테고리로 묶고**, 홈은 짧게 둔다.

## 구조

- 탭 4개(2026-11-29): **홈(네이티브) · 거래 · 정산 · 전체메뉴** (`core/navigation/app-tabs/config/tabs.ts`). 거래·정산·전체메뉴는 탭마다 WebView 하나가 웹 SPA의 `/transactions`·`/settlement`·`/menu`를 연다(`features/web-tabs`, 설계 `webview.md`). 이전 가맹점 탭은 빠졌다(가맹점 정보는 웹 전체메뉴로 옮겨 갈 예정).
- 아이콘: 거래 `creditcard`/`credit_card`, 정산 `wonsign.circle`/`account_balance_wallet`, 전체메뉴 `line.3.horizontal`/`menu`. 웹 탭은 네이티브 맨 위로·루트로 효과를 끄고 같은 탭 다시 누름을 웹(`tab.reselect`)이 처리한다.
- **홈**: 매출 요약 카드 등(아래 "현재 구현"). 상단 바: 알림만. 설정 진입점은 웹 전체메뉴 "설정"(`nav.openNative`) 하나다(임시 홈 톱니는 2026-11-29 제거).
- **전체메뉴**: 웹이 그린다(메뉴 정의는 웹 `entities/menu/model/catalog.ts`, 로그아웃은 브리지 `auth.signOutRequest` → 앱 확인 대화상자). 네이티브 전체메뉴 화면(`menu-screen`, 카테고리 행)은 삭제했다.
- 네이티브 `features/menu`에는 카탈로그(`MENU_CATALOG`, `/feature/[id]`의 id 검사)·`openMenuItem`·`/feature/[id]` 임시 화면만 남았다. 혜택·선지급·알림(공지 placeholder)은 화면이 생기기 전까지 임시 화면으로 연다.
- 홈 카드 → 웹 탭 경로(`openWebTab(WEB_PATHS.x)`, 브리지 `nav.open`, 전달 방식은 `webview.md` "홈 카드 → 웹 경로"): 오늘 매출 → 거래 `/transactions/history?period=today`, 확인할 일: 결제 실패 → `/transactions/failed?period=today`, 처리 중인 취소 요청 → `/transactions/cancel-requests`(웹 nav 경로는 `period` 쿼리만 받아 상태 필터 없이 목록 전체가 열린다), 자주 쓰는 기능: 결제 요청 → 거래 탭 첫 화면 `/transactions`(웹에 문자·카카오톡을 합친 경로가 없음), 현금영수증 → `/transactions/cash-receipts`, 내 가맹점 > → `/menu/merchant-info`, 최신 공지 → `/menu/notices/<id>`, FAQ → `/menu/faq`. 이번 달 매출·입금 예정은 탭 루트만 연다. 웹 라우트 값은 `features/web-tabs/model/web-paths.ts` 한 곳(웹 카탈로그 `entities/menu/model/catalog.ts`의 page id와 맞춘다).

## 단일 출처

- `features/menu/model/catalog.ts`: 카테고리와 항목(`MENU_CATALOG`). 항목마다 필요한 capability(`requires`). 항목 열기는 `model/open-menu-item.ts`(`openMenuItem`).
- `features/auth/model/capabilities.ts`: 계정 타입별 capability 맵(`Record<UserType, Capabilities>`). 화면은 `useCapabilities()`만 읽고 타입 숫자를 비교하지 않는다.
- 새 항목: `MenuItemId`, `MENU_CATALOG`, i18n `menu.items.<id>`(ko/en)를 함께 추가한다(전체메뉴 행은 아이콘 없는 텍스트 행).

## capability 현재 값 (레거시 분석 기준)

타입 이름은 `user-types.md` 1절(0 `CoNo`, 1 `Mid`, 2 `Gid`, 3 `L3Vid` 딜러, 4 `L2Vid` 대리점, 5 `L1Vid` 총판, 9 `Vgrp`). 2026-11-29 타입 정의를 바로잡을 때 값별 동작은 바꾸지 않았다.

| capability | 의미 | 타입 |
| --- | --- | --- |
| `canPay` | 수기결제/SMS결제/선지급 노출 | 0 `CoNo`, 1 `Mid` |
| `canLookUpPreferredBusiness` | 우대사업자 조회 | 2 `Gid`(미확정), 3, 4, 5, 9 |
| `showHierarchyFilter` | 자기 아래 계층 필터(L1→L2→L3→GID→MID 중 해당 레벨) | 2 `Gid`, 3, 4, 5, 9 |
| `storeInfo` | `detail`(자기 가맹점 상세) / `list`(하위 가맹점 목록) | 1은 detail, 나머지 list |

- 2 `Gid`는 영업 계층이 아닌 가맹점 묶음인데 지금은 레거시 앱의 값 2 동작을 따라 VID 계열과 같은 값이다. 결제 진입점·우대사업자 조회 노출은 확인 대기(`user-types.md` 5절).

가맹점별로 서버가 주는 스위치(수기결제/SMS/선결제 사용 여부)는 로그인 응답 계약이 정해지면 `canPay`에 합친다. 클라이언트의 capability는 보안 경계가 아니다 (서버가 토큰으로 범위를 정한다).

## 홈 / 전체메뉴 디자인 (2차 갱신)

참고: Designus 레퍼런스(앱 화면 모음)에서 올리브영, 치지직, 트래블월렛 등을 확인했다. 공통 패턴은 ① 상단 바: 왼쪽 브랜드 로고, 오른쪽 알림(검색) 아이콘 ② 홈 첫 화면은 핵심 숫자/잔액 카드 하나 ③ 하단 탭 아이콘. 다음 항목은 근거가 약해 빼거나 옮겼다.

- 홈(4차): 토스뱅크/신한 SOL/트래블월렛 캡처 분석(카드-온-캔버스, 굵은 제목 + `>`, 아이콘 배지 + 라벨 + 굵은 금액 + 작은 톤 버튼, 차트 없음)을 따른다. `TabScreen canvas` 위의 흰 `HomeCard`들: 가맹점 카드(가맹점명 >, 오늘 매출 [내역], 다음 입금 예정 [조회], 승인/취소 건수) → 이번 달 매출 [내역] → 선지급 프로모션 카드(선지급 가능 계정만, `PrepayBanner`) → 고객지원 카드(공지사항/FAQ 행, `SupportCard`). 아이콘 그리드는 전체메뉴와 중복이라 뺐다. 값은 `GET /api/home/summary`(`docs/backend-contract/home-summary.md`)에서 온다(서버는 아직 더미 값을 준다).
- 색 토큰 `canvas`/`card`/`tonal`을 `shared/theme/colors.ts`에 추가했다(라이트/다크 둘 다).
- 이전 기록: mms-mobile 홈은 공지 마키 → 오늘 매출 → 정산금액 → 결제 숏컷 → 배너 → 추이 차트 → 결제유형 → 순위 → FAQ였다. 근거 조사: 오늘얼마(오늘 매출 + 입금 예정), 쿠팡이츠 사장님, 요기요 사장님. 서버 요약 값의 형태는 확정 전이다.
- (2026-11-29 이전) 전체메뉴: `AppHeader` + 카테고리 제목 + 아이콘/설명 없는 텍스트 행(chevron만). 설정은 `계정 > 설정`(`/settings`). 지금은 웹 전체메뉴로 바뀌었다(위 "구조").
- 알림 아이콘은 지금 공지사항 placeholder로 이동한다. 알림함 API가 생기면 별도 화면으로 바꾸고 미확인 표시(점)를 붙인다.
- 홈 보강(5차, 토스/신한/트래블월렛 캡처 기준): 신한 홈 하단의 "금액 숨기기", 토스의 "11월 소비 ⟳", 트래블월렛의 "환율 기준 시각"에서 가져와 가맹점 카드 하단에 ① "HH:mm 기준 ⟳"(탭하면 새로고침, `dataUpdatedAt`) ② "금액 숨기기/보기"(가게 카운터에서 손님에게 금액이 보이지 않게, 기기에 기억: `shared/model/hide-amounts-store.ts`, 웹 탭 `prefs`도 같은 값)를 넣었다. 홈 배경은 `canvas`(라이트 #F2F4F8) 위에 흰 카드 — 토스/신한 홈의 연한 회색-파랑 배경과 흰 카드 구성이다.
- 이번 달 무이자 혜택 배너(`BenefitBanner`): mms-mobile의 "N월 무이자 혜택 안내" 이미지 배너에서 용도만 가져오고 모양은 현재 카드 레이아웃에 맞췄다. 앱의 메인 컬러는 빨강이라 이 배너를 `action` 빨강 채움 + 흰 글자(`NativeText tone="onAction"`, 대비 4.94)로 그려 홈의 유일한 강조로 둔다(로고용 `brand`는 배경/글자에 쓰지 않는다). 탭하면 `benefits` 항목(전체메뉴 고객지원)으로 이동하며 화면은 아직 placeholder다. 혜택 내용(카드사별 무이자 안내)의 서버 데이터/이미지는 아직 정해지지 않았다.

## 현재 구현 (리뷰 반영, 2026-11)

- 홈 카드 순서(2026-11-30 디자인 시안 `Home.dc` 반영, 모든 계정 같은 틀. 서버가 안 보낸 선택 블록은 생략): 상단 이름표(단일: 상호 + 아이디, 여러 가맹점: "전체 가맹점" + 수, 누를 수 없음) + 알림 → 오늘 매출 대표 카드(`HH:mm 기준 ⟳`, 눈 아이콘으로 금액 숨기기) → 입금 예정·이번 달 매출 타일 → 결제 실패(있을 때만) → 선지급 배너 → 최근 7일 막대(오늘만 action 색) → 최근 거래 3건(여러 가맹점은 가맹점명 접두) → 내 가맹점 → 공지/혜택 → 고객센터(카카오톡·전화 + FAQ) → 약관·버전. 단일/여러 가맹점 분기는 `features/home/model/home-scope.ts` 한 곳. 이전 기록의 "차트 없음"·`BenefitBanner`·`StoreCard`는 이후 바뀌었다.
- 홈 개편(2026-11-30 2차, 사용자 결정: Shopify·Stripe·Square·토스페이먼츠 상점관리자 홈 참고): 최근 거래 카드 삭제(웹 거래내역과 중복), 결제 실패 행 → "확인할 일" 카드(0이 아닌 항목만: 오늘 결제 실패·처리 중인 취소 요청, 모두 0이면 숨김), "바로가기" 카드 추가(결제 요청·거래내역·정산내역·현금영수증, 모든 계정 같음, 2×2 칸이고 손쉬운 사용 글꼴이면 칸을 세로로 쌓음), 선지급 배너는 모든 계정(`prepayAvailable`·capability 조건 삭제), 빈 느낌을 줄이는 블록 2개(서버 새 API 없이 요약 응답의 선택 필드): 오늘 매출 카드의 "어제 이 시간보다 N%"(Stripe Today의 어제 비교)와 "오늘 결제수단별 매출" 카드(Square Dashboard 결제 수단 위젯). 순서: [오늘 매출 → 입금 예정·이번 달 → 확인할 일 → 바로가기 → 선지급] [최근 7일 → 결제수단별 → 내 가맹점 → 공지/혜택 → 고객센터] → 약관. 넓은 창은 앞 묶음이 왼쪽 칸, 뒤 묶음이 오른쪽 칸(`HomeColumns`, `responsive-ui.md` 1-1).
- 홈 큰 화면 균형(2026-12-01): 늘 있는 카드가 모두 왼쪽 칸, 선택 카드(서버 미전송)가 모두 오른쪽 칸이라 펼친 Fold·Duo에서 오른쪽이 비었다. 묶음을 다시 나눔: [오늘 매출 → 입금 예정·이번 달 → 확인할 일 → 최근 7일 → 자주 쓰는 기능] [결제수단별 → 선지급 → 공지/혜택 → 내 가맹점 → 고객센터] → 약관(폰은 이 순서로 한 칸). "바로가기"는 "자주 쓰는 기능"으로 바꾸고 하단 탭과 겹치는 거래내역·정산내역을 빼 결제 요청·현금영수증 한 줄 두 칸만 둔다(손쉬운 사용 글꼴이면 세로로 쌓음). 카드는 빈 칸을 채우려고 늘리지 않는다.
- 홈 3차 정리(2026-12-01, 핀테크·PG 홈 조사 반영, 사용자 승인 6항목): ① "확인할 일"을 오늘 매출 바로 아래(타일보다 위, 모든 폭) ② 넓은 창에서도 입금 예정·이번 달 타일을 한 줄 두 칸(칸 폭 = 창 폭 ÷ `dashboardColumns` ≥ 360이면 나란히, 손쉬운 사용 글꼴이면 쌓음), 최근 7일을 오른쪽 칸 맨 위로(첫 화면 왼쪽 숫자 + 오른쪽 추이), 두 칸 높이 맞춤으로 "내 가맹점"을 왼쪽 칸 끝으로: [오늘 매출 → 확인할 일 → 첫 결제 안내 → 입금 예정·이번 달 → 자주 쓰는 기능 → 내 가맹점] [최근 7일 → 결제수단별 → 선지급 → 공지/혜택 → 고객센터] → 약관 ③ 자주 쓰는 기능(결제 요청·현금영수증)을 타일 바로 아래로 올림 ④ 7일 막대의 오늘은 옅은 action 색(진행 중) + 캡션 "오늘은 HH:mm 기준, 아직 진행 중이에요"(기준 시각 = `dataUpdatedAt`, 스크린 리더도 이 문장을 읽음) ⑤ 아직 결제가 없는 가맹점(`awaitsFirstSale`: 오늘·이번 달 매출 0이고 최근 7일 매출 없음)은 빈 7일 막대 대신 `FirstSaleCard`("첫 결제를 받아보세요" + [결제 요청 보내기], 홈의 유일한 채움 버튼)를 확인할 일 자리에 보임. 계정 유형이 아니라 수치로만 정한다 ⑥ 상단 이름표에서 내부 가맹점 아이디(`merchantId`) 줄 삭제(단일 가맹점은 상호만, 여러 가맹점의 "가맹점 N곳" 범위 안내는 유지). 요약 스키마에서 `merchantId`를 뺐다(서버가 보내도 무시).
- **RN 홈(2026-12-02 사용자 결정)**: 홈 본문은 RN `ScrollView`/`View`/`Pressable` + `AppText`로 다시 만들었다(UI 라이브러리 없음). 이전 `@expo/ui` 홈 화면과 그 컴포넌트는 `features/home/legacy-expo-ui/`(`legacy-*` 이름, 라우트 미연결, 타입체크·린트만 유지)에 백업했다. 내용·순서·표시 조건·데이터 훅·i18n 키·`testID`는 같다. 스크롤 뷰가 화면 첫 요소(`contentInsetAdjustmentBehavior="automatic"`)이고 상단 이름표(`HomeHeader`)는 스크롤 내용 안에 있다: 홈 탭 다시 누르기로 맨 위로, iOS Liquid Glass 탭 바 아래로 스크롤, 스크롤 시 탭 바 최소화. 나란한 행(타일·자주 쓰는 기능·고객센터 버튼·라벨 | 값)은 `flexWrap`으로 공간이 모자라면 아래 줄로 내려간다(`isLargeText` 분기·`tile-metrics` 삭제). 7일 막대의 오늘 칸은 늘 "오늘"(이전에는 손쉬운 사용 글꼴에서 요일 한 글자). 아이콘은 `AppIcon`(아이콘 크기 고정 `Host`). 한글 줄바꿈은 RN 기본(Android는 음절 중간에서 끊길 수 있음, 사용자 수용).
- 동작은 `features/home/hooks/use-home-screen.ts`, 화면은 렌더링만. 쿼리 키는 `queries/query-keys.ts`(`homeQueryKeys.summary()`), `staleTime` 1분 + 앱 포그라운드 복귀 시 refetch.
- 첫 로딩 중에는 "불러오는 중" 카드, 캐시 없이 실패하면 "다시 시도" 카드. 캐시가 있는 상태의 새로고침(⟳) 실패는 수치를 유지하고 `presentationOf`가 `toast`인 오류만 `error:<code>` 토스트로 알린다. 새로고침 중에는 기준 시각 대신 "새로고침 중".
- `WeekCard` 막대·요일 칸은 폭을 계산하지 않고 `flex: 1`로 카드 폭을 똑같이 나눈다(막대 위 모서리 6, 아래 2).
- 설정: 푸시 상태는 `checking`/`granted`/`denied`/`unavailable`(`expo-notifications` 없는 빌드), 언어는 `@expo/ui` `Picker`(메뉴), 버전은 `expo-application`의 네이티브 버전(홈 하단과 같은 값).
