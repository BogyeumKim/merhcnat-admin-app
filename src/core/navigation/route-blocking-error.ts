import { router } from 'expo-router';

import { isSignedInNow, signOutLocally } from '@/features/auth';
import { blockingErrorRoute, type BlockingPresentation, type BlockingRoute } from '@/shared/api/blocking-error-route';
import type { ApiError } from '@/shared/api/errors';
import { setBlockingNavigator } from '@/shared/lib/blocking-navigation';
import { dismissKeyboard } from '@/shared/lib/focused-field';
import { holdBlockingPayload } from '@/shared/model/blocking-payload';

import { getCurrentPath } from './current-path';

/** 같은 순간 여러 쿼리·mutation이 같은 이유로 실패해도 화면을 한 번만 띄운다(경로 갱신은 렌더 뒤라 그 사이를 막는다). */
const SETTLE_MS = 1000;
let settlingUntil = 0;

/**
 * 로그인 중에 받으면 세션을 끝내는 차단 오류. 점검(503 `MAINTENANCE`)·필수 업데이트(403 `UPDATE_REQUIRED`)는 서버 전체(모든 API)가
 * 막혀 세션을 쓸 수 없고(앱 단위), 잠김·정지(400 `ACCOUNT_LOCKED`·`ACCOUNT_SUSPENDED`)는 이 계정으로 더 진행할 수 없다(계정 단위,
 * 잠김은 서버가 세션도 지운다). 어느 쪽이든 해제 후에는 로그인부터 다시 한다.
 */
const ENDS_SESSION: ReadonlySet<BlockingPresentation> = new Set(['maintenance', 'update', 'locked', 'suspended']);

/** 계정 안내(잠김, 정지): 로그인 전에 받으면 진행 중이던 인증 시트·화면을 닫고 로그인 화면 바로 위에 띄운다(스택 [로그인, 안내]). */
const OVER_SIGN_IN: ReadonlySet<BlockingPresentation> = new Set(['locked', 'suspended']);

/**
 * 차단 오류(점검, 업데이트, 보안 위험 기기, 잠김, 정지)를 전용 화면으로 보낸다. 앱 전체에서 이 한 곳만 한다
 * (`QueryCache`/`MutationCache` `onError`, 화면의 `useErrorPresenter` 모두 여기로 온다).
 * - 이미 그 화면이 떠 있거나(포커스 복귀 refetch가 다시 실패) 방금 이동했으면 또 이동하지 않고 `true`(처리됨)만 돌려준다.
 * - 로그인 중 점검·업데이트·잠김·정지: 열린 시트·모달을 모두 닫고(`dismissAll`) 스택 전체를 차단 화면 하나로 바꾼 뒤(`replace`)
 *   로컬 로그아웃한다(토큰·쿼리 캐시 삭제, "로그아웃했어요" 안내 없음). 뒤에 앱 화면이 남지 않는다.
 *   이동을 로그아웃보다 먼저 큐에 넣는다: 차단 화면은 `Stack.Protected` 밖이라 로그인 중에도 등록되어 있고, `Stack.Protected`가
 *   로그인 후 화면 그룹을 지울 때 포커스가 이미 차단 화면에 있어 정리(`REMOVE_ROUTES`)가 포커스 화면을 건드리지 않는다.
 *   이전 방식(로그아웃 → 화면 그룹이 바뀐 뒤 effect에서 `replace('/sign-in')` + 안내 `push`)은 기기에서 렌더 오류
 *   ("Cannot read property 'pathname' of null")와 처리되지 않은 `REMOVE_ROUTES` 경고를 내고 안내가 뜨지 않았다(Galaxy Fold, 2026-11-29).
 *   잠김·정지 안내의 [로그인 화면으로]·뒤로가기는 아래 화면이 없으므로 로그인으로 교체한다(`returnToSignIn`, 새 로그인 화면·빈 폼).
 * - 로그인 전 잠김·정지(2단계 인증 중 otp/send·otp/verify 포함): 열린 시트·모달을 로그인 화면까지 닫고(`dismissAll`) 그 위에
 *   띄운다(`push`) → 스택은 [로그인, 안내]. 인증 시트를 남기지 않는다(시트 `removed` 정리로 challenge·토큰 폐기).
 *   로그인 화면은 마운트된 채 남아 아이디·비밀번호가 유지된다. 로그인 화면만 있으면(로그인 요청 자체의 잠김) `push`만 한다.
 * - 그 밖(보안 위험 기기, 로그인 전 점검·업데이트): 지금 화면 위에 띄운다(`push`). 뒤로가기는 각 화면이 막는다(앱 종료).
 * 같은 틱의 `dismissAll` + `push`/`replace`는 안전하다: expo-router 58은 이동을 큐에 넣고 순서대로 상태에 적용해 한 번에 커밋하므로
 * `push`는 닫힌 뒤의 스택 기준으로 계산되고, 네이티브는 [시트 닫기 → 안내 띄우기]를 한 번의 갱신으로 받는다.
 * `dismissAll`은 닫을 화면이 있을 때만 부른다: 루트 스택에 화면이 하나뿐이면 `POP_TO_TOP`을 처리할 곳이 없어 개발 경고가 난다.
 * 표시 값(가린 아이디·시각·버전)은 `holdBlockingPayload`로 넘기고 경로에는 파라미터를 싣지 않는다. 차단 화면은 이 값이 없으면
 * (외부 딥링크 등) 아무것도 그리지 않는다. 외부 링크는 애초에 `+native-intent`(`./native-intent.ts`)가 차단 화면에 닿지 못하게 한다.
 * 차단 오류가 아니면 `false`.
 */
export function routeBlockingError(error: ApiError): boolean {
  const blocking = blockingErrorRoute(error);
  if (!blocking) return false;
  showBlockingScreen(blocking);
  return true;
}

/**
 * 차단 화면으로 이동한다(위 `routeBlockingError`의 이동 규칙, 중복 방지 포함). 서버 오류가 아닌 차단(시작 시 기기 보안 검사)도
 * 이 함수로 같은 화면·같은 표시 값 전달 방식을 쓴다.
 */
export function showBlockingScreen(blocking: BlockingRoute): void {
  if (getCurrentPath() === blocking.href || Date.now() < settlingUntil) return;
  settlingUntil = Date.now() + SETTLE_MS;
  // 입력 중에 차단되면 입력란이 사라져도 키보드가 차단 화면 위에 남지 않게 내린다(세션 종료 경로는 `signOutLocally`도 내린다).
  void dismissKeyboard();
  // 표시 값은 URL이 아니라 메모리로 넘긴다(딥링크 위조 방지). 화면은 마운트 때 이 값을 읽는다.
  holdBlockingPayload(blocking);

  if (ENDS_SESSION.has(blocking.kind) && isSignedInNow()) {
    if (router.canDismiss()) router.dismissAll();
    router.replace(blocking.href);
    signOutLocally();
    return;
  }
  if (OVER_SIGN_IN.has(blocking.kind) && router.canDismiss()) router.dismissAll();
  router.push(blocking.href);
}

setBlockingNavigator(routeBlockingError);
