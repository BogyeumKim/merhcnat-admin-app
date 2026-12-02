import { useEffect, useState } from 'react';

import { useTranslation } from '@/shared/i18n';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { showErrorToast, showSuccessToast } from '@/shared/ui/toast';

import { useBiometricEligible } from '../model/biometric-follow-up';
import { biometricKey } from '../model/biometric-key';
import { isBiometricLoginEnrolled } from '../model/biometric-login';
import { useDisableBiometric, useEnrollBiometric } from '../mutations/use-biometric-enrollment';

/**
 * 설정 > 보안 > 생체 인증 로그인 토글. 대상(메시지 코드 계정)이고 생체를 쓸 수 있을 때만 보인다(켜져 있으면 끌 수 있게 항상 보인다).
 * 켜기: 등록 제안의 [등록하기]와 같다("다시 보지 않기"를 고른 사용자도 여기서 켤 수 있다). 끄기: 서버 등록 해제 후 로컬 키 삭제.
 */
export function useBiometricLoginSetting() {
  const { t } = useTranslation();
  const eligible = useBiometricEligible();
  const [enabled, setEnabled] = useState(false);
  const [available, setAvailable] = useState(false);
  const runOnce = useRunOnce();
  const showFailed = () => showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') });
  const presentError = useErrorPresenter({ onInline: showFailed });

  useEffect(() => {
    let active = true;
    void Promise.all([isBiometricLoginEnrolled(), biometricKey.isAvailable()]).then(([isEnrolled, isAvailable]) => {
      if (!active) return;
      setEnabled(isEnrolled);
      setAvailable(isAvailable);
    });
    return () => {
      active = false;
    };
  }, []);

  const enroll = useEnrollBiometric({
    onSuccess: (result) => {
      if (result === 'enrolled') {
        setEnabled(true);
        showSuccessToast({ id: 'biometric-enrolled', title: t('auth.biometricLogin.enrolled') });
      } else if (result !== 'cancelled') {
        showFailed();
      }
    },
    onError: presentError,
  });
  const disable = useDisableBiometric({
    onSuccess: () => {
      setEnabled(false);
      showSuccessToast({ id: 'biometric-off', title: t('settings.biometricOff') });
    },
    onError: presentError,
  });

  return {
    visible: eligible && (enabled || available),
    enabled,
    pending: enroll.isPending || disable.isPending,
    toggle: (next: boolean) =>
      runOnce((done) => (next ? enroll.mutate(undefined, { onSettled: done }) : disable.mutate(undefined, { onSettled: done }))),
  };
}
