import { useWindowDimensions } from 'react-native';

/** 아이콘이 커지는 상한. 확립된 표준값은 없어 우리가 정했다: 24 아이콘이 36까지 커져 44 터치 영역 안에 남는다. */
const MAX_SCALE = 1.5;

export function inlineIconSize(base: number, fontScale: number) {
  return Math.round(base * Math.min(Math.max(fontScale, 1), MAX_SCALE));
}

/**
 * 글자 옆에서 뜻을 전하는 도구·상태 아이콘(지우기, 비밀번호 보기, 새로고침, 오류 표시)의 크기: 휴대폰 글자 크기와 함께 커진다.
 * 행 끝 쉐브론, 머리 줄 버튼, 탭, 색 메뉴 타일은 고정 크기라 쓰지 않는다(토스·WooCommerce와 같은 구분, 2026-12-23).
 */
export function useInlineIconSize(base: number) {
  return inlineIconSize(base, useWindowDimensions().fontScale);
}
