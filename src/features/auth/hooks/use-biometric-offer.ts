import { router } from 'expo-router';
import { useEffect } from 'react';

import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { showErrorToast, showSuccessToast } from '@/shared/ui/toast';

import { finishBiometricOffer } from '../model/biometric-follow-up';
import { declineBiometricOffer } from '../model/biometric-login';
import { useEnrollBiometric } from '../mutations/use-biometric-enrollment';

/**
 * 등록 제안 시트의 동작. [등록하기]: 생체 프롬프트 한 번으로 등록(비밀번호 재입력 없음, 서버가 세션·기기에 묶인 챌린지로 확인).
 * 프롬프트를 닫으면(취소) 시트를 그대로 두어 다시 고를 수 있게 한다. [나중에]: 닫기(다음 로그인에 다시 제안).
 * [다시 보지 않기]: 이 기기에 기억하고 닫기(설정에서 직접 켤 수 있다). 시트가 어떻게 닫히든 후속 작업을 끝낸다(공지 팝업이 이어진다).
 */
export function useBiometricOffer() {
  const { t } = useTranslation();
  const runOnce = useRunOnce();
  const close = () => navigateOnce(() => router.back());
  const presentError = useErrorPresenter({
    onInline: () => showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') }),
  });

  const enroll = useEnrollBiometric({
    onSuccess: (result) => {
      switch (result) {
        case 'enrolled':
          showSuccessToast({ id: 'biometric-enrolled', title: t('auth.biometricLogin.enrolled') });
          close();
          break;
        case 'cancelled':
          break;
        case 'lockedOut':
        case 'unavailable':
        case 'failed':
          showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') });
          close();
          break;
      }
    },
    onError: presentError,
  });

  // 스와이프·뒤로가기로 닫혀도 같다: 화면이 사라지면 후속 작업이 끝난다.
  useEffect(() => finishBiometricOffer, []);

  return {
    pending: enroll.isPending,
    register: () => runOnce((done) => enroll.mutate(undefined, { onSettled: done })),
    later: close,
    never: () => {
      declineBiometricOffer();
      close();
    },
  };
}
