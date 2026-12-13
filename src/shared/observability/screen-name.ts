/**
 * Expo Router 세그먼트(`useSegments()`, 동적 값이 아니라 파일 이름 `[id]`)로 화면 이름을 만든다.
 * 그룹 `(tabs)`, 동적 세그먼트 `[id]`/`[...rest]`, `index`는 뺀다: 이름에 id·사용자 값이 들어가지 않는다. 남는 것이 없으면 홈(`(tabs)/index`).
 */
const OMITTED_SEGMENT = /^(\(.*\)|\[.*\]|index)$/;

export const toScreenName = (segments: readonly string[]): string =>
  segments.filter((segment) => !OMITTED_SEGMENT.test(segment)).join('/') || 'home';
