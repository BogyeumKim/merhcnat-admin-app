# legacy-20261203

2026-12-03 실무 표준 대시보드(넓은 창 2/3 + 1/3, 데이터 기반 배치)로 바꾸기 전의 RN 홈 백업. `legacy-expo-ui/`와 같은 방식이다.
라우트에 연결하지 않고 어디서도 import하지 않는다(타입체크·린트만 통과 유지). 바뀌지 않은 카드(`components/*`)는 지금 파일을 그대로 쓴다.

- `legacy-home-screen.tsx`: 화면(같은 폭 두 칸, `start`/`end` 묶음)
- `legacy-home-columns.tsx`: 같은 폭 두 칸 배치
- `legacy-use-home-screen.ts`: 화면 동작 훅
- `legacy-week-card.tsx`: 최근 7일 세로 막대 차트
