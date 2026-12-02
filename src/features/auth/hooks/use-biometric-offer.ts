import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { showErrorToast, showSuccessToast } from '@/shared/ui/toast';

import { finishBiometricOffer, useBiometricOfferKind } from '../model/biometric-follow-up';
import { declineBiometricOffer } from '../model/biometric-login';
import { useEnrollBiometric } from '../mutations/use-biometric-enrollment';

/**
 * 등록 제안 시트의 동작. 변형(`kind`)은 둘이다.
 * - `offer`(처음 제안): [등록하기] · [나중에](다음 로그인에 다시 제안) · [다시 보지 않기](이 기기에 기억, 설정에서 직접 켤 수 있음).
 * - `reenroll`(키 무효화 뒤 재등록 안내): [다시 등록하기] · [나중에]. 다시 등록하지 않고 닫히면(나중에·스와이프·등록 실패)
 *   서버 등록을 해제하고 표식을 지워 '사용 안 함'으로 맞춘다(`finishBiometricOffer(true)`). 은행 앱처럼 꺼진 채로 두고 사용자가 설정에서 켠다.
 * [등록하기]는 생체 프롬프트 한 번(비밀번호 재입력 없음). 프롬프트를 닫으면(취소) 시트를 그대로 두어 다시 고를 수 있다.
 * 시트가 어떻게 닫히든 후속 작업을 끝낸다(공지 팝업이 이어진다).
 */
export function useBiometricOffer() {
  const { t } = useTranslation();
  const kind = useBiometricOfferKind();
  const runOnce = useRunOnce();
  /** 등록에 성공했거나 진행 중: 닫혀도 끄지 않는다(진행 중인 등록과 서버 해제가 겹치지 않게). */
  const keepRef = useRef(false);
  const close = () => navigateOnce(() => router.back());
  const failed = () => {
    keepRef.current = false;
    showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') });
  };
  const presentError = useErrorPresenter({ onInline: failed });

  const enroll = useEnrollBiometric({
    onMutate: () => {
      keepRef.current = true;
    },
    onSuccess: (result) => {
      switch (result) {
        case 'enrolled':
          showSuccessToast({ id: 'biometric-enrolled', title: t('auth.biometricLogin.enrolled') });
          close();
          break;
        case 'cancelled':
          keepRef.current = false;
          break;
        case 'lockedOut':
        case 'unavailable':
        case 'failed':
          failed();
          close();
          break;
      }
    },
    onError: (error) => {
      keepRef.current = false;
      presentError(error);
    },
  });

  // 스와이프·뒤로가기로 닫혀도 같다: 화면이 사라지면 후속 작업이 끝난다.
  useEffect(() => () => finishBiometricOffer(kind === 'reenroll' && !keepRef.current), [kind]);

  return {
    kind,
    pending: enroll.isPending,
    register: () => runOnce((done) => enroll.mutate(undefined, { onSettled: done })),
    later: close,
    never: () => {
      declineBiometricOffer();
      close();
    },
  };
}
