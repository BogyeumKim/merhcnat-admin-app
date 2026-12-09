import { router } from 'expo-router';
import { useEffect } from 'react';

import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { showErrorToast, showSuccessToast } from '@/shared/ui/toast';

import { clearStepUpFlow, isStepUpCurrent, useStepUpFlowState } from '../../step-up/model/step-up-store';
import { useEnrollBiometric } from '../mutations/use-biometric-enrollment';

/**
 * 설정에서 생체 인증을 켤 때의 본인 확인 시트(`/biometric-step-up`). 본인 확인이 끝나면 이 시트에서 바로 등록(생체 프롬프트)하고 닫는다.
 * 등록이 어떻게 끝나든(성공·취소·실패) 닫으며, 성공이 아니면 토글은 꺼진 채로 남는다. 본인 확인 상태가 없으면(직접 열림·로그아웃) 바로 닫는다.
 * 시트가 사라지면 본인 확인 상태를 지운다.
 */
export function useBiometricStepUpScreen() {
  const { t } = useTranslation();
  const stored = useStepUpFlowState();
  // 이 로그인 세션에서 시작한 본인 확인만 쓴다(이전 세션의 늦은 응답이 보이지 않게).
  const flow = stored && isStepUpCurrent(stored) ? stored : null;
  const runOnce = useRunOnce();
  const close = () => navigateOnce(() => router.back());
  const failed = () => showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') });
  const presentError = useErrorPresenter({ onInline: failed });

  const enroll = useEnrollBiometric({
    onSuccess: (result) => {
      if (result === 'enrolled') showSuccessToast({ id: 'biometric-enrolled', title: t('auth.biometricLogin.enrolled') });
      else if (result !== 'cancelled') failed();
      close();
    },
    onError: (error) => {
      presentError(error);
      close();
    },
  });

  // 본인 확인 상태 없이 열림(직접 열림 등): 그릴 것이 없으니 닫는다.
  const missing = flow === null;
  useEffect(() => {
    if (missing) navigateOnce(() => router.back());
  }, [missing]);

  useEffect(() => clearStepUpFlow, []);

  return {
    flow,
    continuing: enroll.isPending,
    onVerified: () => {
      if (flow) runOnce((done) => enroll.mutate(undefined, { onSettled: done }));
    },
    cancel: close,
  };
}
