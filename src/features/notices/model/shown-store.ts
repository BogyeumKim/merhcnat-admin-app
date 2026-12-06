import { createStore } from 'zustand/vanilla';

import { registerSignOutHandler } from '@/features/auth';

/**
 * 이번 로그인 세션에 이미 띄운 공지 화면 경로(`/notice-required`, `/notice-popup`). 메모리 전용(`persist` 없음).
 * 컴포넌트 ref에 두면 Android가 글꼴 크기 변경 등으로 Activity를 다시 만들 때 React 트리와 함께 초기화되어
 * 공지가 다시 떴다(JS 런타임·로그인 세션은 그대로). 렌더에 쓰지 않고 실행기만 읽으므로 vanilla store로 둔다.
 */
const shownStore = createStore<{ paths: ReadonlySet<string> }>()(() => ({ paths: new Set<string>() }));

export const wasNoticeShown = (path: string) => shownStore.getState().paths.has(path);

export function markNoticeShown(path: string) {
  if (wasNoticeShown(path)) return;
  shownStore.setState((state) => ({ paths: new Set(state.paths).add(path) }));
}

// 다음 로그인(다른 계정일 수 있다)에는 다시 띄운다.
registerSignOutHandler(() => shownStore.setState({ paths: new Set<string>() }));
