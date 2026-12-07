# legacy-20261207

2026-12-07 홈 공지 블록(카드사 무이자 + 최근 공지) 추가와 상단 이름표 누르기(가맹점 정보) 전의 홈 백업(얼린 참고본).
라우트에 연결하지 않고 어디서도 import하지 않는다. `tsconfig.json`·`eslint.config.js`의 `legacy-*` 제외로 타입체크·린트 대상이 아니다.

- `legacy-home-header.tsx`: 누를 수 없는 이름표
- `legacy-home-screen.tsx`, `legacy-use-home-screen.ts`: 공지 블록 없는 화면과 화면 동작 훅(지금 파일 `../../*`을 쓴다)
