import { useMutation } from '@tanstack/react-query';

import { asApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import { requestWithChallenge } from '../../login/model/challenge-vault';
import { holdTempPasswordToken } from '../../password/model/temp-password-vault';
import { getAuthChallenge } from '../../session/model/auth-flow-store';
import { registerDevicePush } from '../../session/model/device-push';
import { assertTokenIssued, completeSignIn } from '../../session/model/session-store';
import { isChallengeCancelled } from '../../shared/model/challenge-holder';
import type { Authenticated, BiometricChallenge } from '../../shared/model/schemas';
import { verifyWithBiometric, type BiometricFallbackReason } from '../model/biometric-login';

/** 화면이 받는 결과: 로그인 완료, 임시비밀번호 변경 필요, 인증번호로 확인(이유 포함). */
export type BiometricVerifyResult =
  | { status: 'AUTHENTICATED' }
  | { status: 'TEMP_PASSWORD_REQUIRED' }
  | { status: 'USE_CODE'; reason: BiometricFallbackReason };

/**
 * 로그인 생체 단계의 서비스 측(`MFA_REQUIRED`의 `biometric`, 인증번호 대신). 같은 challenge(`challenge-vault`)로 요청하므로 흐름이 취소되면
 * 결과를 버린다. 성공 처리는 인증번호 검증과 같다(`completeSignIn`, 푸시 동기화). 서버 차단 오류는 `onError`로 넘긴다.
 */
export function useBiometricVerify(callbacks?: UseMutationCallback<BiometricVerifyResult>) {
  return useMutation({
    mutationFn: async (challenge: BiometricChallenge): Promise<{ result: BiometricVerifyResult; authenticated?: Authenticated }> => {
      const outcome = await requestWithChallenge((challengeToken, signal) => verifyWithBiometric(challenge, challengeToken, signal));
      if (outcome.kind === 'useCode') return { result: { status: 'USE_CODE', reason: outcome.reason } };
      const { result } = outcome;
      if (result.status === 'TEMP_PASSWORD_REQUIRED') {
        holdTempPasswordToken(result.challengeToken, result.reason, result.userId ?? getAuthChallenge()?.enteredUserId ?? null);
        return { result: { status: 'TEMP_PASSWORD_REQUIRED' } };
      }
      assertTokenIssued();
      return { result: { status: 'AUTHENTICATED' }, authenticated: result };
    },
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: ({ result, authenticated }) => {
      if (authenticated) {
        completeSignIn(authenticated, 'biometric', getAuthChallenge()?.enteredUserId ?? null);
        void registerDevicePush();
      }
      callbacks?.onSuccess?.(result);
    },
    onError: (error) => {
      if (isChallengeCancelled(error)) return;
      callbacks?.onError?.(asApiError(error));
    },
    onSettled: () => callbacks?.onSettled?.(),
  });
}
