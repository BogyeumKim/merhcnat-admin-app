import { useMutation } from '@tanstack/react-query';

import { asApiError } from '@/shared/api/errors';
import type { UseMutationCallback } from '@/shared/api/types';

import { isChallengeCancelled } from '../../shared/model/challenge-holder';
import type { ChallengeMethod, SendCodeResult } from '../../shared/model/schemas';
import { authApi } from '../api/auth-api';
import { requestWithChallenge } from '../model/challenge-vault';

/**
 * 서버에 일회용 코드 발송을 요청한다. 수신처는 앱이 아니라 서버가 정한다.
 * challenge 토큰은 호출 시점에 메모리 vault에서 읽으므로 mutation 변수가 되지 않는다(변수는
 * mutation 캐시에 남는다). 토큰이 폐기되었다면 로그인이 만료된 것이며 호출자는 로그인 화면으로 돌려보내진다.
 * 요청 도중 사용자가 시트를 닫으면 요청을 중단하고, 닫힌 화면에 오류 토스트가 뜨지 않게 결과를 알리지 않는다.
 */
export function useSendCode(callbacks?: UseMutationCallback<SendCodeResult>) {
  return useMutation({
    mutationFn: ({ channel }: { channel: ChallengeMethod }) =>
      requestWithChallenge((challengeToken, signal) => authApi.sendCode({ challengeToken, channel, signal })),
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (result) => callbacks?.onSuccess?.(result),
    onError: (error) => {
      if (isChallengeCancelled(error)) return;
      callbacks?.onError?.(asApiError(error));
    },
    onSettled: () => callbacks?.onSettled?.(),
  });
}
