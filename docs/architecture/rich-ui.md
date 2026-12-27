# 풍부한 화면 기준 (2026-12-23 사용자 지시)

앱(홈·설정·로그인)과 웹 탭(거래·정산·전체메뉴)이 함께 따르는 기준. 근거: `docs/ui-references/`(토스·신한 SOL·당근 실기 조사).
2026-12-06 "카드 줄이기, 차트 없음"은 이 문서로 대체한다. 계정별 규칙·실패 시 배치 유지·큰 글씨·진동 없음은 그대로다.

## 화면마다 갖출 것

- **대표 요소 하나**: 화면의 첫인상이 되는 큰 숫자나 그림. 꽉 찬 색 면은 화면에 하나만 둔다(SOL 포인트 카드).
- **숫자에는 맥락**: 비교(지난 기간), 추이(차트), 구성(비율 막대) 중 하나를 붙인다. 같은 숫자를 두 카드에서 되풀이하지 않는다.
- **색 아이콘**: 메뉴·할 일·가맹점처럼 "무엇인지" 알리는 아이콘은 여러 색 그림(Microsoft Fluent color, MIT) + 무채색 타일(`IconBadge`, `colorIcons`). 앱과 웹이 같은 뜻에 같은 그림을 쓰고, 새 그림도 같은 세트에서 고른다(직접 그리지 않는다, SVG `filter`는 뺀다). 설정 행·로그인 도움말·인증 수단도 같은 그림(`IconBadgeHost`). 상태·차단 화면은 단색 `StatusArt`. 하단 탭은 Fluent regular → 선택하면 filled, 상단 도구는 단색. **직접 그리지 않는 이유(2026-12-23 조사)**: 전담 디자이너 없이는 모양을 고르게 유지하기 어렵다. 한 세트로 통일하고, 디자이너가 생기면 브랜드에 꼭 필요한 몇 개만 새로 그린다. 빨강은 브랜드 주요 버튼·대표 카드·위험에만.
- **빈·로딩·실패**: 같은 배치. 빈 상태는 그림 배지 + 한 줄 + (있으면) 다음 행동.
- **움직임**: 값이 처음 나타날 때와 눌렀을 때만, 150–300ms. "동작 줄이기"면 없앤다. 반복 애니메이션 없음.
  - 앱에 있는 움직임: 차트 자라기(`Reveal`), 상태 그림(`StatusArt`), 읽지 않은 알림 점, 로딩 덮개가 옅어짐(`FadeCover`: 웹 탭 로딩. 홈 스켈레톤은 바로 바뀐다), iOS 버튼 눌림(`AppPressable`, Android는 리플). 곡선은 `shared/ui/motion.ts` 하나.
  - 방식: Reanimated CSS 전환·애니메이션으로 transform·opacity만(JS 스레드 밖, 배치 계산 없음). 새 라이브러리 없음. 사라지는 움직임에 `exiting`은 쓰지 않는다(4.7.1 Android 문제, 4.7.2에서 수정).
  - 넣지 않는 것: 금액 숫자가 굴러 올라가는 효과(중간값이 실제 금액으로 읽힌다), 탭 전환, 목록 행의 순차 등장, 새로고침마다 되풀이되는 등장, 카드 재배치.

- **공용 부품**: 색조 `shared/ui/tones.ts`(`Tone`), 행 아이콘 `IconBadge`, 상태·빈 화면 그림 `StatusHeader`/`StatusArt`, 화면 배경 `PlainFormScreen`의 `wash`. 화면에서 원·그라디언트를 직접 그리지 않는다.

## 모양

- 카드 모서리 앱 `radius.ts`·웹 `--radius-lg`의 지금 값. 그림자 대신 면 색 차이. 간격은 4의 배수.
- 글자 단계는 지금 토큰만 쓴다. 금액은 tabular, 큰 숫자는 굵게.

## 차트

- 계열 색은 `chart1`→`chart4` 순서 고정(웹 `--chart-*` 같은 값). 5개째부터는 "그 외"(중립색).
- 막대는 얇게, 위쪽만 둥글게(4), 조각 사이 2 간격. 계열이 둘 이상이면 범례와 값 글자를 둔다. 축은 하나, 격자는 옅게.
- 강조는 하나(오늘·이번 달). 나머지는 같은 색의 옅은 단계나 중립색.
- 스크린 리더에는 그림 대신 요약 문장을 읽어 준다. 막대를 누르면 값이 보인다.
- 라이브러리: 앱 `react-native-gifted-charts`(react-native-svg), 웹 `recharts`.

## 폴더블·넓은 창

- 기기가 아니라 창 크기로만 나눈다: compact < 600, medium 600–839, expanded ≥ 840.
- 펼치면 카드가 늘어나는 것이 아니라 칸이 늘어난다: 홈은 두 칸, 목록은 목록+상세, 메뉴는 여러 칸 격자. 긴 글과 폼은 읽기 폭을 지킨다.
- 두 칸의 높이가 크게 다르지 않게 카드를 나눈다. 접었다 펴도 스크롤·입력·선택을 유지한다.
- 접힌 iPhone Duo(466pt, 한쪽 상태 띠 84pt)와 iPhone SE(375pt)에서도 그림이 잘리지 않는다.
- 좌우 여백 24, 칸 사이 24(넓은 창). 목록+상세의 목록 칸은 360이 기본, 보조 칸은 medium 1:1·expanded 약 7:3.
- 격자는 짝수 칸(접는 선이 칸 가운데를 지나지 않게). 버튼·시트·입력칸은 넓은 창에서 창 폭을 꽉 채우지 않는다.
- 왼쪽·오른쪽 안전 영역은 따로 계산한다(Duo는 한쪽에만 상태 띠). 배경은 끝까지, 내용은 안쪽으로.
- 터치 영역: iOS 44pt, Android 48dp 이상.
- Apple은 폭 기준 숫자를 공개하지 않고 size class만 둔다. 600·840은 Google 기준이다. 접는 선 폭도 두 회사 모두 숫자가 없다.

출처(2026-12-23 확인): [Apple HIG iPhone Duo](https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo) ·
[Android 창 크기 분류](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes) ·
[Android 표준 레이아웃](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts) ·
[Android 적응형 품질 Tier 2](https://developer.android.com/docs/quality-guidelines/adaptive-app-quality/tier-2) ·
[Samsung 큰 화면·폴더블](https://developer.samsung.com/one-ui/largescreen-and-foldable/intro.html).
Material 3 여백 24는 검색 요약으로만 확인했다(사이트 본문을 읽지 못함).

## 만들지 않는 것

- 서버에 없는 값을 실제처럼 보이게 하지 않는다. 개발 빌드는 더미 한 벌, 출시 빌드는 빈 상태.
- 직접 만든 차트·캐러셀·탭 바, 기기 이름 분기, 뜻 없는 장식 그림.
