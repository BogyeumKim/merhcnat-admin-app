import { useMutation } from '@tanstack/react-query';

import { asApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import { signInWithBiometric, type BiometricFallbackReason } from '../model/biometric-login';
import { registerDevicePush } from '../model/device-push';
import type { Authenticated } from '../model/schemas';
import { assertTokenIssued, completeSignIn } from '../model/session-store';
import { holdTempPasswordToken } from '../model/temp-password-vault';

/** 화면이 받는 결과: 로그인 완료, 임시비밀번호 변경 필요, 사용자가 닫음, 비밀번호 로그인으로 안내. */
export type BiometricLoginResult =
  | { status: 'AUTHENTICATED' }
  | { status: 'TEMP_PASSWORD_REQUIRED' }
  | { status: 'CANCELLED' }
  | { status: 'USE_PASSWORD'; reason: BiometricFallbackReason };

/**
 * 생체 로그인의 서비스 측. 성공 처리는 비밀번호 로그인과 같다(`completeSignIn`, 푸시 동기화).
 * 서버 오류(점검·잠김·정지·네트워크)는 `onError`로 넘어가 화면 표시기가 기존 경로로 보여준다.
 */
export function useBiometricLogin(callbacks?: UseMutationCallback<BiometricLoginResult>) {
  return useMutation({
    mutationFn: async (): Promise<{ result: BiometricLoginResult; authenticated?: Authenticated }> => {
      const outcome = await signInWithBiometric();
      switch (outcome.kind) {
        case 'cancelled':
          return { result: { status: 'CANCELLED' } };
        case 'usePassword':
          return { result: { status: 'USE_PASSWORD', reason: outcome.reason } };
        case 'signedIn':
          break;
      }
      const { result } = outcome;
      if (result.status === 'TEMP_PASSWORD_REQUIRED') {
        holdTempPasswordToken(result.challengeToken, result.reason, result.userId ?? null);
        return { result: { status: 'TEMP_PASSWORD_REQUIRED' } };
      }
      assertTokenIssued();
      return { result: { status: 'AUTHENTICATED' }, authenticated: result };
    },
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: ({ result, authenticated }) => {
      if (authenticated) {
        completeSignIn(authenticated);
        void registerDevicePush();
      }
      callbacks?.onSuccess?.(result);
    },
    onError: (error) => callbacks?.onError?.(asApiError(error)),
    onSettled: () => callbacks?.onSettled?.(),
  });
}
