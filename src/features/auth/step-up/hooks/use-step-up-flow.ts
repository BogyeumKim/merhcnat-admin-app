import { useState } from 'react';

import type { ApiError } from '@/shared/api/errors';
import { getSessionGeneration } from '@/shared/api/session-token';
import { useTranslation } from '@/shared/i18n';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { showErrorToast, showSuccessToast } from '@/shared/ui/toast';
import { useAnnounce } from '@/shared/ui/use-announce';

import { RESENT_TOAST_ID, STEP_SETTLE_MS, toSentCode, type SentCode } from '../../login/hooks/use-verify-flow';
import { useCodeSheetDetents } from '../../shared/hooks/use-code-sheet-detents';
import type { ChallengeMethod, ChallengeOption } from '../../shared/model/schemas';
import { startStepUpFlow } from '../model/step-up-store';
import { useSendStepUpCode, useStartStepUp, useVerifyStepUpCode } from '../mutations/use-step-up';

type StepUpFlowOptions = {
  methods: ChallengeOption[];
  /** 인증번호 확인 성공: 호출자가 바로 등록(생체 프롬프트)으로 잇는다. */
  onVerified: () => void;
  /** 그만둠(X·발송 한도): 호출자가 시트를 닫는다. 토글은 꺼진 채로 남는다. */
  onCancel: () => void;
  /** 등록 제안 시트 안에 들어갈 때만 detent를 바꾼다(전용 시트는 항상). */
  ownsSheetDetents?: boolean;
};

/**
 * 생체 등록 전 본인 확인(step-up)의 단계: 받을 곳 선택 → 인증번호 입력. 로그인 인증 시트(`useVerifyFlow`)와 같은 화면 부품
 * (`MethodChoice`, `CodeEntry`)·시트 높이·발송 상태를 쓰고, 다른 점만 여기 둔다.
 * - 서버 상태가 세션에 있어 challenge 토큰이 없다. 인증번호는 mutation 변수에만 있다(`gcTime: 0`, 로그 금지).
 * - `STEP_UP_EXPIRED`: step-up을 처음부터 다시 시작한다(새 수단 목록, 화면은 `flowId`로 첫 단계). `STEP_UP_SEND_LIMIT_EXCEEDED`: 토스트 + 닫기.
 * - 틀린 코드(`STEP_UP_OTP_INVALID`)는 칸을 비우고 로그인과 같은 문구, 남은 횟수는 보이지 않는다. 입력 시간 지남(`STEP_UP_OTP_EXPIRED`)은 다시 받기.
 * - 잠김(`ACCOUNT_LOCKED`) 등 차단 오류는 공용 표시기가 기존 잠김 화면 흐름으로 보낸다.
 */
export function useStepUpFlow({ methods, onVerified, onCancel, ownsSheetDetents = true }: StepUpFlowOptions) {
  const { t } = useTranslation();
  const runOnce = useRunOnce();
  const [sent, setSent] = useState<SentCode | null>(null);
  const [errorCode, setErrorCode] = useState<ApiError['code'] | null>(null);
  const [attempt, setAttempt] = useState(0);

  const errorMessage = errorCode === null ? null : errorCode === 'STEP_UP_OTP_INVALID' ? t('auth.verify.wrongCode') : t(`errors.${errorCode}`);
  useAnnounce(errorMessage);
  useCodeSheetDetents(sent !== null, ownsSheetDetents);

  const presentError = useErrorPresenter({ onInline: ({ code }) => setErrorCode(code) });
  const clearError = () => setErrorCode(null);

  const restart = useStartStepUp();

  /** `STEP_UP_EXPIRED`: 처음부터 다시. 세대는 요청 때 읽고, 결과는 이 화면이 남아 있고 같은 세션일 때만 쓴다(호출 옵션 콜백). */
  const startOver = () => {
    const generation = getSessionGeneration();
    restart.mutate(undefined, {
      onSuccess: (next) => {
        if (generation !== getSessionGeneration()) return;
        if (next.length === 0) {
          showErrorToast({ id: 'step-up-no-contact', title: t('auth.stepUp.noContact') });
          onCancel();
          return;
        }
        startStepUpFlow(next, generation);
      },
      onError: (error) => {
        if (generation !== getSessionGeneration()) return;
        presentError(error);
        onCancel();
      },
    });
  };

  const handleError = (error: ApiError) => {
    if (error.code === 'STEP_UP_SEND_LIMIT_EXCEEDED') {
      showErrorToast({ id: `error:${error.code}`, title: t(`errors.${error.code}`) });
      onCancel();
      return;
    }
    if (error.code === 'STEP_UP_EXPIRED') {
      showErrorToast({ id: `error:${error.code}`, title: t(`errors.${error.code}`) });
      startOver();
      return;
    }
    presentError(error);
  };

  const sendCode = useSendStepUpCode({ onMutate: clearError, onError: handleError });
  const verifyCode = useVerifyStepUpCode({
    onMutate: clearError,
    onError: (error) => {
      if (error.code !== 'ACCOUNT_LOCKED') setAttempt((count) => count + 1);
      handleError(error);
    },
  });

  const send = (method: ChallengeMethod, { resend = false } = {}) =>
    runOnce((done) =>
      sendCode.mutate(
        { channel: method },
        {
          onSuccess: (result) => {
            if (resend) showSuccessToast({ id: RESENT_TOAST_ID, title: t('auth.verify.resent') });
            setAttempt(0);
            setSent(toSentCode(method, result));
          },
          onSettled: done,
        },
      ),
    );

  const verify = (code: string) => runOnce((done) => verifyCode.mutate({ code }, { onSuccess: onVerified, onSettled: done }));

  return {
    methods,
    sent,
    errorMessage,
    attempt,
    sending: sendCode.isPending || restart.isPending,
    sendingMethod: sendCode.isPending ? (sendCode.variables?.channel ?? null) : null,
    verifying: verifyCode.isPending,
    expired: errorCode === 'STEP_UP_OTP_EXPIRED',
    send,
    resend: () => {
      if (sent) send(sent.method, { resend: true });
    },
    verify,
    clearError,
    // 같은 자리의 수단 카드가 두 번째 탭을 받아 코드를 보내지 않게 잠깐 잠근다(로그인 흐름과 같음).
    backToMethod: () =>
      runOnce((done) => {
        setSent(null);
        clearError();
        setTimeout(done, STEP_SETTLE_MS);
      }),
    cancel: onCancel,
  };
}
