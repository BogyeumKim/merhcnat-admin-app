import { useMutation } from '@tanstack/react-query';

import { asApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import { holdTempPasswordToken } from '../../password/model/temp-password-vault';
import { getAuthChallenge } from '../../session/model/auth-flow-store';
import { registerDevicePush } from '../../session/model/device-push';
import { assertTokenIssued, completeSignIn } from '../../session/model/session-store';
import { isChallengeCancelled } from '../../shared/model/challenge-holder';
import type { ChallengeMethod, VerifyResult } from '../../shared/model/schemas';
import { authApi } from '../api/auth-api';
import { requestWithChallenge } from '../model/challenge-vault';

type VerifyInput = { channel: ChallengeMethod; code: string };

/**
 * 서버에서 코드를 검증한다. 성공하면 로그인이 완료되고 라우트 가드가 화면을 교체한다. 임시비밀번호 계정은 변경 화면으로 간다.
 * 사용자가 그사이 시트를 닫았으면(challenge 폐기) 요청을 중단하고 결과를 버린다: 토큰을 적용하지 않고(`signal` → `apiTokenJson`),
 * 로그인 완료·임시비밀번호 토큰 보관도 하지 않으며, 화면 콜백에 오류로도 알리지 않는다.
 */
export function useVerifyCode(callbacks?: UseMutationCallback<VerifyResult>) {
  return useMutation({
    mutationFn: async ({ channel, code }: VerifyInput) => {
      const result = await requestWithChallenge((challengeToken, signal) =>
        authApi.verifyCode({ challengeToken, channel, code, signal }),
      );
      if (result.status === 'TEMP_PASSWORD_REQUIRED') {
        holdTempPasswordToken(result.challengeToken, result.reason, result.userId ?? getAuthChallenge()?.enteredUserId ?? null);
        return { status: result.status };
      }
      assertTokenIssued();
      return result;
    },
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (result) => {
      if (result.status === 'AUTHENTICATED') {
        completeSignIn(result, 'otp', getAuthChallenge()?.enteredUserId ?? null);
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
