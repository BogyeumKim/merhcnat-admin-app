/**
 * form sheet 높이(detent) 묶음. 창이 낮거나 큰 글꼴이면 쓰지 않고 `useWindowLayout().fullSheetDetent`를 쓴다.
 * - `verify`: 인증 시트 라우트 기본값(단계 훅이 곧 덮어쓴다).
 * - `help`: "로그인이 안 되나요?" 시트.
 * - `choice`: 인증 선택 단계(기기 확인, 받을 곳 선택, 연락처 없음).
 * - `code`: 인증번호 입력 단계(키보드에 맞춰 커진다).
 */
export type SheetDetents = Record<'verify' | 'help' | 'choice' | 'code', number[]>;
