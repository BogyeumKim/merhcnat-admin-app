# legacy-20261206

2026-12-06 레퍼런스 기반 디자인 정리와 같은 날 홈 재구성 전의 홈 백업(얼린 참고본).
라우트에 연결하지 않고 어디서도 import하지 않는다. 재구성 때 지운 모델·i18n 키를 참조하므로 `tsconfig.json`·`eslint.config.js`에서 `legacy-*` 폴더를 제외했다(타입체크·린트 대상 아님). 백업끼리는 서로를 import하고, 일부는 지금 파일(`../*`)을 쓴다.

- `legacy-home-screen.tsx`, `legacy-use-home-screen.ts`: 화면과 화면 동작 훅
- `legacy-home-card.tsx`(`IconBadge` neutral = 행동색 글리프), `legacy-home-button.tsx`(`outlined` 다시 시도)
- 그 밖의 `legacy-*-card.tsx`, `legacy-home-header.tsx`, `legacy-summary-*.tsx`, `legacy-prepay-banner.tsx`
