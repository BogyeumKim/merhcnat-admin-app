import { getSessionGeneration } from '@/shared/api/session-token';
import { useTranslation } from '@/shared/i18n';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { showErrorToast } from '@/shared/ui/toast';

import { startStepUpFlow } from '../model/step-up-store';
import { useStartStepUp } from '../mutations/use-step-up';

/**
 * 등록 챌린지가 400 `STEP_UP_REQUIRED`일 때: step-up을 시작해 수단을 받아 두고(`step-up-store`) 호출자가 본인 확인 화면을 띄운다
 * (등록 제안 시트는 같은 시트 안에서, 설정은 `/biometric-step-up` 시트). 연락처가 없거나 시작에 실패하면 안내만 하고 토글은 꺼진 채로 둔다.
 * 화면 동작(`onReady`)은 호출 옵션 콜백에 둔다: 요청한 화면이 사라졌으면 불리지 않는다. 세션 세대는 요청을 보낼 때 읽고,
 * 응답 때 세대가 바뀌었으면(그사이 로그아웃, 다른 계정 로그인) 결과를 버린다.
 */
export function useBeginStepUp() {
  const { t } = useTranslation();
  const presentError = useErrorPresenter({
    onInline: () => showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') }),
  });
  const start = useStartStepUp();

  const begin = (onReady: () => void) => {
    const generation = getSessionGeneration();
    start.mutate(undefined, {
      onSuccess: (methods) => {
        if (generation !== getSessionGeneration()) return;
        if (methods.length === 0) {
          showErrorToast({ id: 'step-up-no-contact', title: t('auth.stepUp.noContact') });
          return;
        }
        startStepUpFlow(methods, generation);
        onReady();
      },
      onError: (error) => {
        if (generation === getSessionGeneration()) presentError(error);
      },
    });
  };

  return { begin, pending: start.isPending };
}
