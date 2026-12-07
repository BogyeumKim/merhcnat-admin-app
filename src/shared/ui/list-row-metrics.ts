import { spacing } from '@/shared/theme';

/** 목록 행(`InfoRows`, `MenuRow`)의 안쪽 요소 간격과 위아래 여백. 두 컴포넌트가 같은 행 높이를 갖게 한 곳에 둔다. */
export const LIST_ROW_GAP = spacing.xs;
export const LIST_ROW_PADDING = spacing.md - spacing.xxs;
/** 목록 행의 좌우 안쪽 여백. 행이 그룹 폭을 다 채워 누름 표시(Android 리플)가 그룹 가장자리까지 가고, 글자는 이만큼 들어간다. */
export const LIST_ROW_INSET = spacing.md;
/** 행 끝 이동 표시(쉐브론 >)·선택 메뉴 표시 크기. 앱 전체가 이 하나를 쓴다(2026-12-06: 14·16·18이 섞여 있었다). */
export const DISCLOSURE_SIZE = 18;
/** 펼치기·접기 쉐브론(도움말 항목, 업데이트 화면 자세히 보기): 행의 주 동작이라 한 단계 크다. */
export const EXPAND_SIZE = 22;
