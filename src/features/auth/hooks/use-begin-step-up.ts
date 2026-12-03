import { useTranslation } from '@/shared/i18n';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { showErrorToast } from '@/shared/ui/toast';

import { startStepUpFlow } from '../model/step-up-store';
import { useStartStepUp } from '../mutations/use-step-up';

/**
 * 등록 챌린지가 400 `STEP_UP_REQUIRED`일 때: step-up을 시작해 수단을 받아 두고(`step-up-store`) 호출자가 본인 확인 화면을 띄운다
 * (등록 제안 시트는 같은 시트 안에서, 설정은 `/biometric-step-up` 시트). 연락처가 없거나 시작에 실패하면 안내만 하고 토글은 꺼진 채로 둔다.
 */
export function useBeginStepUp(onReady: () => void) {
  const { t } = useTranslation();
  const presentError = useErrorPresenter({
    onInline: () => showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') }),
  });
  const start = useStartStepUp({
    onSuccess: (methods) => {
      if (methods.length === 0) {
        showErrorToast({ id: 'step-up-no-contact', title: t('auth.stepUp.noContact') });
        return;
      }
      startStepUpFlow(methods);
      onReady();
    },
    onError: presentError,
  });

  return { begin: () => start.mutateAsync().then(() => undefined, () => undefined), pending: start.isPending };
}
