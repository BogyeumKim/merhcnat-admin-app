import { useState } from 'react';

import type { BlockingPayloads, BlockingPresentation } from '@/shared/api/blocking-error-route';
import { getAccessToken } from '@/shared/api/session-token';

type HeldPayload = { [K in BlockingPresentation]: { kind: K; data: BlockingPayloads[K] } }[BlockingPresentation];

/**
 * 마지막 차단 오류의 표시 값(가린 아이디, 잠긴 시각, 점검 시각, 필요 버전). 메모리 전용 모듈 변수(`challenge-vault`와 같은 방식)이며
 * 렌더링 중 구독하지 않는다(화면은 마운트 때 한 번 읽는다). 이동 직전 `showBlockingScreen`(`routeBlockingError`)만 채우고 다음 차단 오류가 덮어쓴다.
 * 차단 화면은 URL 파라미터를 읽지 않는다: 외부 앱·웹의 딥링크가 진짜 화면 안에 임의 문구를 넣지 못하게 하기 위해서다.
 */
let held: HeldPayload | null = null;

export function holdBlockingPayload(payload: HeldPayload) {
  held = payload;
}

/** `kind`의 값이 없으면(앱 내부 이동이 아님) `null`: 화면은 아무것도 그리지 않고 `blockingFallbackHref()`로 보낸다. */
export function getBlockingPayload<K extends BlockingPresentation>(kind: K): BlockingPayloads[K] | null {
  return held?.kind === kind ? (held.data as BlockingPayloads[K]) : null;
}

/** 화면이 처음 마운트될 때의 값을 고정한다(떠나는 동안 값이 바뀌어도 다시 그리지 않음). */
export function useBlockingPayload<K extends BlockingPresentation>(kind: K) {
  const [payload] = useState(() => getBlockingPayload(kind));
  return payload;
}

/**
 * 값 없이 열린 차단 화면이 돌아갈 곳. 비로그인일 때 `/`(보호된 탭)로 `replace`하면 처리되지 않으므로 로그인 화면으로 보낸다.
 * 로그인 여부는 React 밖에서도 읽히는 토큰으로 판단한다(`query-provider`와 같은 기준).
 */
export const blockingFallbackHref = () => (getAccessToken() === null ? ('/sign-in' as const) : ('/' as const));
