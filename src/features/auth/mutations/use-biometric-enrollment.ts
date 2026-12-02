import { useMutation } from '@tanstack/react-query';

import { asApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import { disableBiometric, enrollBiometric, type BiometricEnrollResult } from '../model/biometric-login';

/** 사용자가 고른 생체 등록(등록 제안 시트, 설정). 대화상자 없는 재등록은 `biometric-follow-up`이 직접 부른다. */
export function useEnrollBiometric(callbacks?: UseMutationCallback<BiometricEnrollResult>) {
  return useMutation({
    mutationFn: enrollBiometric,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (result) => callbacks?.onSuccess?.(result),
    onError: (error) => callbacks?.onError?.(asApiError(error)),
    onSettled: () => callbacks?.onSettled?.(),
  });
}

/** 설정에서 생체 로그인 끄기: 서버 등록 해제 후 로컬 키 삭제. */
export function useDisableBiometric(callbacks?: UseMutationCallback) {
  return useMutation({
    mutationFn: disableBiometric,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: () => callbacks?.onSuccess?.(),
    onError: (error) => callbacks?.onError?.(asApiError(error)),
    onSettled: () => callbacks?.onSettled?.(),
  });
}
