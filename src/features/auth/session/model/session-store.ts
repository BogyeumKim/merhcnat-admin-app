import { create } from 'zustand';
import { combine } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

import { ApiError, type ErrorCode } from '@/shared/api/errors';
import { resetSessionActivity } from '@/shared/api/session-activity';
import { getAccessToken, setAccessToken, setUnauthorizedHandler } from '@/shared/api/session-token';
import { env } from '@/shared/config/env';
import { dismissKeyboard } from '@/shared/lib/focused-field';
import { clearAnalyticsUser, identifyAnalyticsUser, logLoginEvent, type LoginMethod } from '@/shared/observability/analytics';


import { clearAccountKey, setAccountKey } from './account-key';
import { authFlowActions } from './auth-flow-store';
import { mockDevScenarioOf } from './dev-scenario';
import type { UserType } from './user-type';
import { resetBiometricFollowUp, startBiometricFollowUp } from '../../biometric/model/biometric-follow-up';
import { resetBiometricGate } from '../../biometric/model/biometric-gate';
import { clearTempPasswordToken } from '../../password/model/temp-password-vault';
import type { Authenticated } from '../../shared/model/schemas';
import { clearStepUpFlow } from '../../step-up/model/step-up-store';

/**
 * 세션이 끝난 이유(로그인 화면 안내 문구를 고른다). `replaced`: 다른 로그인이 이 세션을 대체(`SESSION_REPLACED`),
 * `expired`: 유휴 만료·세션 삭제·유효하지 않은 토큰, `notAllowed`: 로그인 중 요청이 400 `LOGIN_NOT_ALLOWED`(계정 상태가 사용 중이 아님)를 받아
 * 앱이 로그아웃함(지금은 설정 > 비밀번호 변경뿐, `use-change-password`).
 */
export type SessionEndReason = 'replaced' | 'expired' | 'notAllowed';

type State = {
  userType: UserType | null;
  /** 로그인한 아이디. 비밀번호 변경 규칙("아이디 포함 금지") 힌트 전용이며 로그·화면 출력에 쓰지 않는다. 모르면 `null`. */
  userId: string | null;
  sessionEnded: SessionEndReason | null;
};

const initialState: State = { userType: null, userId: null, sessionEnded: null };

/**
 * 로그인 상태. 액세스 토큰 자체는 여기에 없다: API 클라이언트가 읽고 교체할 수 있도록 `shared/api/session-token`의
 * 메모리에 있다. 이 store의 어떤 값도 저장하지 않는다(`persist` 금지: 아이디도 앱을 끄면 사라진다).
 */
const useSessionStore = create(
  combine(initialState, (set) => ({
    actions: {
      signIn: (userType: UserType, userId: string | null) => set({ userType, userId, sessionEnded: null }),
      /** `ended`: 서버가 세션을 끝낸 이유. 로그아웃과 같은 갱신에서 설정하므로 내비게이터가 두 화면 그룹이 모두 없는 상태를 거치지 않는다. */
      clear: (ended: SessionEndReason | null = null) =>
        set({ userType: null, userId: null, sessionEnded: ended }),
      sessionEnded: (ended: SessionEndReason | null) => set({ sessionEnded: ended }),
    },
  })),
);

/** `userType`은 `0`(유효한 유형)일 수 있으므로 로그인 여부는 `!== null`로 판단하고 truthiness를 쓰지 않는다. */
export function useSession() {
  return useSessionStore(
    useShallow((store) => ({ userType: store.userType, isSignedIn: store.userType !== null })),
  );
}

export const useIsSignedIn = () => useSessionStore((store) => store.userType !== null);

/** React 외부 코드용(화면 제거 리스너 등). */
export const isSignedInNow = () => useSessionStore.getState().userType !== null;

/** 서버가 세션을 끝냄(토큰을 실은 요청에 401): 로그인 전에 로그아웃 안내가 먼저 나온다. */
export const useSessionEnded = () => useSessionStore((store) => store.sessionEnded !== null);

/** 안내 문구용 종료 이유(안내가 없으면 `null`). */
export const useSessionEndReason = () => useSessionStore((store) => store.sessionEnded);

/** 안내를 확인함: 로그인 화면으로 이동한다. */
export const acknowledgeSessionEnded = () => useSessionStore.getState().actions.sessionEnded(null);

/** 로그인한 아이디(모르면 `null`). 비밀번호 규칙 힌트 전용: 로그나 화면에 내보내지 않는다. */
export const useSignedInUserId = () => useSessionStore((store) => store.userId);

/** 웹 탭 첫 주소에 붙일 mock 계정의 dev 시나리오(mock 모드가 아니면 `undefined`). */
export const useMockDevScenario = () => useSessionStore((store) => mockDevScenarioOf(store.userId, env.apiMock));

const signOutHandlers = new Set<() => void>();

/** feature가 외부 레이어를 import하지 않고도 바깥 레이어가 로그아웃에 반응(예: 쿼리 캐시 삭제)하게 한다. */
export function registerSignOutHandler(handler: () => void) {
  signOutHandlers.add(handler);
  return () => signOutHandlers.delete(handler);
}

/** 토큰이 적용되지 않은 `AUTHENTICATED`(예: 응답 도중 로그아웃해 세션 세대가 바뀜)로는 로그인하지 않는다. */
export function assertTokenIssued() {
  if (getAccessToken() === null) throw new ApiError({ status: 200, code: 'INVALID_RESPONSE' });
}

type SignInResult = Pick<Authenticated, 'userType' | 'userId' | 'biometric' | 'analyticsId'>;

/**
 * 인증이 완전히 성공했을 때 한 번 호출된다(토큰은 이미 메모리에 있음). 아이디는 서버가 준 값을 우선하고,
 * 없으면 사용자가 입력한 값(`enteredUserId`)을 쓴다.
 */
export function completeSignIn(result: SignInResult, method: LoginMethod, enteredUserId: string | null = null) {
  authFlowActions().clear();
  // 유휴 판단(`app-foreground.ts`)의 기준점: 로그인 요청이 서버 세션을 막 시작했다.
  resetSessionActivity();
  const userId = result.userId ?? enteredUserId;
  useSessionStore.getState().actions.signIn(result.userType, userId);
  identifyAnalyticsUser(result.analyticsId);
  setAccountKey(result.analyticsId, userId);
  logLoginEvent(method);
  // 생체 로그인 후속 작업(계정별 로컬 키 정리, 등록 제안, 재등록 대기면 재등록 안내 시트). 토큰이 메모리에 있어야 한다.
  startBiometricFollowUp(result.biometric, userId);
}

/**
 * 로컬 로그아웃: 토큰, 세션, 대기 중인 challenge, 생체 확인 기록·생체 로그인 후속 작업을 버린 뒤 핸들러가 정리하게 한다.
 * `reason`을 주면 로그인 화면이 그 이유로 안내를 먼저 보여준다(사용자가 직접 로그아웃하면 없음).
 * 키보드도 내린다: 입력 중 세션이 끝나면(401·유휴 만료) 입력란이 사라져도 iOS 키보드가 안내·로그인 화면 위에 남았다(iPhone Duo 실측).
 */
export function signOutLocally(reason: SessionEndReason | null = null) {
  void dismissKeyboard();
  setAccessToken(null);
  clearAnalyticsUser();
  clearAccountKey();
  authFlowActions().clear();
  clearTempPasswordToken();
  clearStepUpFlow();
  resetBiometricGate();
  resetBiometricFollowUp();
  useSessionStore.getState().actions.clear(reason);
  signOutHandlers.forEach((handler) => handler());
}

/** 서버가 세션을 끝냄: 로컬에서 로그아웃하고 이유를 기억해 안내가 설명할 수 있게 한다. */
function endSessionFromServer(code: ErrorCode) {
  // `UNAUTHORIZED`(→ `TOKEN_EXPIRED`), `SESSION_EXPIRED`, 알 수 없는 401은 모두 일반 만료 안내로 보여준다.
  signOutLocally(code === 'SESSION_REPLACED' ? 'replaced' : 'expired');
}

// 토큰을 실은 요청에 401이 오면 세션이 끝난다.
setUnauthorizedHandler(endSessionFromServer);
