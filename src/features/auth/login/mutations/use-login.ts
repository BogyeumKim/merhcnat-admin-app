import { useMutation } from '@tanstack/react-query';

import { asApiError, isApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import { holdTempPasswordToken } from '../../password/model/temp-password-vault';
import { forgetAppAttestKey } from '../../session/model/app-attest';
import { authFlowActions } from '../../session/model/auth-flow-store';
import { getDeviceInfo } from '../../session/model/device-info';
import { registerDevicePush } from '../../session/model/device-push';
import { assertTokenIssued, completeSignIn } from '../../session/model/session-store';
import type { LoginResult } from '../../shared/model/schemas';
import { authApi } from '../api/auth-api';
import { holdChallengeToken } from '../model/challenge-vault';

type LoginInput = { userId: string; password: string };

/**
 * 로그인 요청. 서버가 iOS App Attest 키를 모르면(`DEVICE_ATTESTATION_REQUIRED`) 키를 버리고 한 번만 다시 보낸다:
 * 다시 만든 `device`가 새 키를 증명·등록하고 새 nonce로 assertion을 만든다. 두 번째 실패는 그대로 오류다.
 */
async function requestLogin(input: LoginInput) {
  const send = async () => authApi.login({ ...input, device: await getDeviceInfo() });
  try {
    return await send();
  } catch (error) {
    if (!isApiError(error) || error.code !== 'DEVICE_ATTESTATION_REQUIRED') throw error;
    forgetAppAttestKey();
    return send();
  }
}

/**
 * 로그인의 서비스 측: API를 호출하고 결과(로그인 완료 또는 대기 중인 challenge)를 기록한다.
 * 내비게이션과 메시지는 `callbacks`를 통해 화면이 담당한다.
 */
export function useLogin(callbacks?: UseMutationCallback<LoginResult>) {
  return useMutation({
    mutationFn: async ({ userId, password }: LoginInput) => {
      const result = await requestLogin({ userId, password });
      if (result.status === 'AUTHENTICATED') {
        assertTokenIssued();
        return result;
      }
      if (result.status === 'TEMP_PASSWORD_REQUIRED') {
        // 임시비밀번호: 변경 화면이 이 토큰으로 호출한다(토큰은 메모리에만).
        holdTempPasswordToken(result.challengeToken, result.reason, result.userId ?? userId.trim());
        return { status: result.status };
      }
      // 코드 단계는 비밀번호 대신 이 토큰을 쓴다(`challenge-vault` 참고): 메모리에 잠시만 보관한다.
      const { challengeToken, ...challenge } = result;
      holdChallengeToken(challengeToken);
      return challenge;
    },
    // 비밀번호는 mutation 변수이므로 호출 후 mutation 캐시에 남기지 않는다(`gcTime: 0`).
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (result, { userId }) => {
      const enteredUserId = userId.trim();
      if (result.status === 'AUTHENTICATED') {
        completeSignIn(result, 'password', enteredUserId);
        void registerDevicePush();
      } else if (result.status === 'CHALLENGE_REQUIRED') {
        // 인증번호 시트가 쓰는 흐름 상태. 생체 challenge는 넣지 않는다(로그인 화면이 바로 쓰고 버린다).
        const { biometric: _biometric, ...challenge } = result;
        authFlowActions().start({ ...challenge, enteredUserId });
      }
      callbacks?.onSuccess?.(result);
    },
    onError: (error) => callbacks?.onError?.(asApiError(error)),
    onSettled: () => callbacks?.onSettled?.(),
  });
}
