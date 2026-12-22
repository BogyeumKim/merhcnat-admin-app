import { useMutation } from '@tanstack/react-query';

import { asApiError, type ApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import { registerDevicePush } from '../../session/model/device-push';
import { assertTokenIssued, completeSignIn, signOutLocally } from '../../session/model/session-store';
import { isChallengeCancelled } from '../../shared/model/challenge-holder';
import { changePassword, changeTempPassword, type ChangePasswordInput } from '../api/password-api';
import { clearTempPasswordToken, getTempPasswordUserId, requestWithTempPassword } from '../model/temp-password-vault';

/**
 * `temporary`: `PASSWORD_CHANGE_REQUIRED`(임시비밀번호·90일 만료)라 로그인 전에 변경(성공하면 로그인까지 완료).
 * `voluntary`: 로그인 중 설정에서 스스로 변경(로그인 유지).
 * 로그인한 채 변경을 강제하는 흐름은 없다: 서버의 `SUCCESS`는 변경 요구 없이만 온다(2026-11-29 확정).
 */
export type PasswordChangeVariant = 'temporary' | 'voluntary';

/**
 * 설정에서 변경하다 받은 400 `LOGIN_NOT_ALLOWED`: 서버는 세션을 지우지 않지만 이 계정은 더 쓸 수 없으므로(서버 권고) 로컬 로그아웃하고
 * 로그인 화면이 이유를 안내한다(`sessionEnded: 'notAllowed'`). 같은 응답의 잠김·정지는 차단 오류라 `MutationCache` → `routeBlockingError`가
 * 로그아웃 + 안내 화면을 처리한다. 로그인 화면(로그인 전)의 `LOGIN_NOT_ALLOWED`는 폼 안 인라인 오류 그대로다.
 */
const endsSessionWhileSignedIn = (variant: PasswordChangeVariant, error: ApiError) =>
  variant === 'voluntary' && error.code === 'LOGIN_NOT_ALLOWED';

/**
 * 비밀번호를 변경한다. `voluntary`는 로그인을 유지한다: 서버가 세션을 새 토큰으로 바꿔 본문 `accessToken`으로 주고
 * `changePassword`가 응답 수락 뒤 메모리 토큰을 교체한다(이전 토큰은 `SESSION_REPLACED`). `temporary`는 변경과 동시에 로그인이 완료된다.
 * `temporary`는 응답 전에 화면을 떠나면(X·Android 뒤로가기) 요청을 중단하고 결과를 버린다: 로그인하지 않고 화면 콜백(오류 토스트 포함)에도
 * 알리지 않는다. 서버에서는 이미 변경됐을 수 있으며 그때는 새 비밀번호로 로그인한다.
 * 비밀번호는 보관하지 않는다(`gcTime: 0`).
 */
export function useChangePassword(variant: PasswordChangeVariant, callbacks?: UseMutationCallback) {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) => {
      if (variant === 'voluntary') {
        await changePassword(input);
        return null;
      }
      const result = await requestWithTempPassword((challengeToken, signal) => changeTempPassword({ ...input, challengeToken, signal }));
      assertTokenIssued();
      return result;
    },
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (result) => {
      // `voluntary`는 새 토큰이 이미 적용돼 더 할 일이 없다.
      if (result) {
        // 아이디를 세션으로 넘긴 뒤 토큰을 버린다(순서 주의).
        completeSignIn(result, 'temp_password', getTempPasswordUserId());
        clearTempPasswordToken();
        void registerDevicePush();
      }
      callbacks?.onSuccess?.();
    },
    onError: (raw) => {
      if (isChallengeCancelled(raw)) return;
      const error = asApiError(raw);
      if (endsSessionWhileSignedIn(variant, error)) {
        // 화면은 곧 사라지고 로그인 화면의 안내가 이유를 보여주므로 화면 콜백(인라인 오류)에 알리지 않는다.
        signOutLocally('notAllowed');
        return;
      }
      callbacks?.onError?.(error);
    },
    onSettled: () => callbacks?.onSettled?.(),
  });
}
