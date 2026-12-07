import { createStore } from 'zustand/vanilla';

import type { ErrorCode } from './errors';

/**
 * 메모리 액세스 토큰 store (zustand vanilla, `persist` 없음). 앱을 켤 때마다 로그아웃 상태로 시작한다.
 * SecureStore에 두지 않는 이유: refresh token이 없고 앱 실행마다 로그인하는 정책이라 디스크에 남길 이유가 없다.
 * API 클라이언트가 React 밖에서 읽고 교체(로그인 완료·비밀번호 변경 응답의 새 토큰)하므로 vanilla store로 둔다.
 *
 * `generation`은 로그아웃할 때마다 증가한다. 요청은 시작 시점의 generation을 기억해 두고, 그사이 세션이
 * 끝났으면 자신의 응답(새 토큰, 401)을 무시한다. 그래서 늦게 온 응답이 로그아웃된 세션을 되살리거나
 * 다음 세션을 로그아웃시키지 못한다.
 */
type TokenState = {
  accessToken: string | null;
  generation: number;
  /**
   * 토큰이 바뀔 때마다(로그인 완료, 비밀번호 변경 교체, 로그아웃) 1씩 오른다. WebView 브리지의 `gen`이다:
   * 웹은 더 낮은 `gen`의 토큰을 무시하고, 앱은 현재 값과 같은 `gen`의 `auth.unauthorized`만 처리한다(교체 전 토큰의 401 무시).
   */
  revision: number;
};

const tokenStore = createStore<TokenState>()(() => ({ accessToken: null, generation: 0, revision: 0 }));

let unauthorizedHandler: ((code: ErrorCode) => void) | null = null;

export const getAccessToken = () => tokenStore.getState().accessToken;
export const getSessionGeneration = () => tokenStore.getState().generation;
export const getTokenRevision = () => tokenStore.getState().revision;

export const setAccessToken = (token: string | null) => {
  tokenStore.setState((state) => ({
    accessToken: token,
    generation: token === null ? state.generation + 1 : state.generation,
    revision: state.revision + 1,
  }));
};

/**
 * 토큰 변경 구독(WebView 브리지가 교체된 토큰·로그아웃을 웹에 알리는 용도). 같은 토큰으로 다시 설정해도 `revision`이 바뀌므로 호출된다.
 * 리스너에 토큰을 넘기지만 로그에 남기지 않는다.
 */
export const subscribeAccessToken = (listener: (token: string | null, revision: number) => void) =>
  tokenStore.subscribe((state, previous) => {
    if (state.revision !== previous.revision) listener(state.accessToken, state.revision);
  });

/** auth feature가 등록: 토큰을 실은 요청이 401로 돌아왔을 때 응답 `code`(종료 이유)와 함께 호출된다. */
export const setUnauthorizedHandler = (handler: ((code: ErrorCode) => void) | null) => {
  unauthorizedHandler = handler;
};
export const notifyUnauthorized = (code: ErrorCode) => unauthorizedHandler?.(code);
