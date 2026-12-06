# legacy-20261206

2026-12-06 레퍼런스 기반 디자인 정리(범주 아이콘 색, secondary 버튼, 스켈레톤, 빈 상태 문구) 전의 홈 백업.
라우트에 연결하지 않고 어디서도 import하지 않는다(타입체크·린트만 통과 유지). 백업끼리는 서로를 import하고, 바뀌지 않은 카드는 지금 파일(`../*`)을 쓴다.

- `legacy-home-screen.tsx`, `legacy-use-home-screen.ts`: 화면과 화면 동작 훅
- `legacy-home-card.tsx`(`IconBadge` neutral = 행동색 글리프), `legacy-home-button.tsx`(`outlined` 다시 시도)
- 그 밖의 `legacy-*-card.tsx`, `legacy-home-header.tsx`, `legacy-summary-*.tsx`, `legacy-prepay-banner.tsx`
