import { useMutation } from '@tanstack/react-query';

import { asApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import type { ChallengeMethod, ChallengeOption, SendCodeResult } from '../../shared/model/schemas';
import { stepUpApi } from '../api/step-up-api';

/** 생체 등록 본인 확인(step-up) 시작: 인증번호를 받을 수단을 받는다. */
export function useStartStepUp(callbacks?: UseMutationCallback<ChallengeOption[]>) {
  return useMutation({
    mutationFn: async () => (await stepUpApi.start()).methods,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (methods) => callbacks?.onSuccess?.(methods),
    onError: (error) => callbacks?.onError?.(asApiError(error)),
    onSettled: () => callbacks?.onSettled?.(),
  });
}

/** step-up 인증번호 발송. 수신처는 서버가 정한다. */
export function useSendStepUpCode(callbacks?: UseMutationCallback<SendCodeResult>) {
  return useMutation({
    mutationFn: ({ channel }: { channel: ChallengeMethod }) => stepUpApi.sendCode({ channel }),
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (result) => callbacks?.onSuccess?.(result),
    onError: (error) => callbacks?.onError?.(asApiError(error)),
    onSettled: () => callbacks?.onSettled?.(),
  });
}

/** step-up 인증번호 검증. 인증번호는 mutation 변수에만 있고(`gcTime: 0`) 로그에 남기지 않는다. */
export function useVerifyStepUpCode(callbacks?: UseMutationCallback) {
  return useMutation({
    mutationFn: async ({ code }: { code: string }) => {
      await stepUpApi.verifyCode({ code });
    },
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: () => callbacks?.onSuccess?.(),
    onError: (error) => callbacks?.onError?.(asApiError(error)),
    onSettled: () => callbacks?.onSettled?.(),
  });
}
