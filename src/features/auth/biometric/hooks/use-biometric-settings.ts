import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { openSheet } from '@/shared/lib/open-sheet';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { useOpenAlertModal } from '@/shared/model/alert-modal-store';
import { showErrorToast, showSuccessToast } from '@/shared/ui/toast';

import { useBeginStepUp } from '../../step-up/hooks/use-begin-step-up';
import { refreshBiometricStatus, useBiometricBlocker, useBiometricBusy, useBiometricStatus } from '../model/biometric-status';
import { useDisableBiometric, useEnrollBiometric } from '../mutations/use-biometric-enrollment';

/**
 * 설정 > 보안의 "생체 인증 로그인" 행(iOS 설정의 Face ID 하위 화면 패턴): 오른쪽 값 '사용 중'/'사용 안 함', 누르면 `/settings/biometric`.
 * 모든 계정에서 보인다(대상이 아니면 화면에서 이유를 보여 준다).
 */
export function useBiometricSettingsRow() {
  const { t } = useTranslation();
  const status = useBiometricStatus();

  return {
    value: t(status === 'on' ? 'settings.biometricValue.on' : 'settings.biometricValue.off'),
    open: () => navigateOnce(() => router.push('/settings/biometric')),
  };
}

/**
 * `/settings/biometric` 화면의 동작. 상태는 `biometric-status` 한 곳에서 읽는다(설정 행과 같은 값).
 * - 켜기: 등록 제안의 [등록하기]와 같다("다시 보지 않기"를 고른 사용자도 여기서 켠다). 로그인 뒤 300초가 지나 서버가 본인 확인을
 *   요구하면(`stepUpRequired`) 본인 확인 시트(`/biometric-step-up`, 로그인 인증번호 시트 부품)를 띄우고, 확인되면 그 시트가 바로 등록한다.
 *   재등록 대기(`reenroll`, 생체 정보 변경)면 바로 등록하지 않고 재등록 안내 시트와 같은 경고(다른 사람의 지문·얼굴이 추가됐을 수 있음)를
 *   대화상자로 먼저 보이고, 확인했을 때만 등록한다. 순서는 경고 → 본인 확인 → 생체 프롬프트.
 * - 끄기: 확인 대화상자 → 서버 등록 해제(`DELETE /api/users/me/biometric`) → 로컬 키 삭제. 서버 동작이 따르므로 확인을 거친다.
 * - 켤 수 없으면(대상 아님, 생체 미등록, OS 잠금) 토글을 끄고 이유를 보여 준다. 켜져 있으면 끌 수는 있다.
 * - 등록·해제가 진행 중이면(이 화면 밖의 백그라운드 해제 포함, `busy`) 토글을 막는다.
 * 화면이 열릴 때와 앱이 포그라운드로 돌아올 때 상태를 다시 읽는다(기기 설정에서 지문·얼굴을 바꾸고 돌아온 경우, `usePushPermission`과 같음).
 */
export function useBiometricSettings() {
  const { t } = useTranslation();
  const status = useBiometricStatus();
  const blocker = useBiometricBlocker();
  const busy = useBiometricBusy();
  const openAlert = useOpenAlertModal();
  const runOnce = useRunOnce();
  const showFailed = () => showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') });
  const presentError = useErrorPresenter({ onInline: showFailed });

  useEffect(() => {
    void refreshBiometricStatus();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshBiometricStatus();
    });
    return () => subscription.remove();
  }, []);

  const beginStepUp = useBeginStepUp();
  const enroll = useEnrollBiometric({
    onSuccess: (result) => {
      if (result === 'enrolled') showSuccessToast({ id: 'biometric-enrolled', title: t('auth.biometricLogin.enrolled') });
      else if (result === 'stepUpRequired') beginStepUp.begin(() => void openSheet('/biometric-step-up'));
      else if (result !== 'cancelled') showFailed();
    },
    onError: presentError,
  });
  const disable = useDisableBiometric({
    onSuccess: () => showSuccessToast({ id: 'biometric-off', title: t('settings.biometricOff') }),
    onError: presentError,
  });

  const enabled = status === 'on';
  const pending = busy || enroll.isPending || disable.isPending || beginStepUp.pending;
  /** 켤 수 없는 이유. 켜져 있으면 끌 수 있으므로 이유로 막지 않는다. */
  const blockedBy = enabled ? null : blocker;

  /** 토글 아래 한 줄(자리는 늘 있다: 읽는 중에는 "확인 중"이라 값이 들어와도 아래 문구가 밀리지 않는다). 켤 수 없는 이유가 우선, 아니면 지금 상태. */
  const statusMessage = () => {
    if (blockedBy) return t(`settings.biometric.blocker.${blockedBy}`);
    if (status === null || status === 'unavailable') return t('settings.pushUnknown');
    return t(`settings.biometric.status.${status}`);
  };

  const startEnroll = () => runOnce((done) => enroll.mutate(undefined, { onSettled: done }));

  /** 생체 정보가 바뀐 뒤 다시 켬: 재등록 안내 시트와 같은 경고를 먼저 보인다(OWASP MASTG-BEST-0037). */
  const confirmReenroll = () =>
    openAlert({
      title: t('auth.biometricLogin.reenroll.title'),
      description: t('auth.biometricLogin.reenroll.body'),
      confirmLabel: t('auth.biometricLogin.reenroll.register'),
      onConfirm: startEnroll,
    });

  const confirmOff = () =>
    openAlert({
      title: t('settings.biometric.offConfirm.title'),
      description: t('settings.biometric.offConfirm.message'),
      confirmLabel: t('settings.biometric.offConfirm.confirm'),
      destructive: true,
      onConfirm: () => runOnce((done) => disable.mutate(undefined, { onSettled: done })),
    });

  return {
    enabled,
    // 계산 전(`null`)에도 토글을 막는다: 잘못된 값으로 켜고 끄지 않게.
    disabled: pending || status === null || blockedBy !== null,
    message: statusMessage(),
    /** 기기에 지문·얼굴이 없을 때만: 기기 설정 열기 링크(등록은 OS가 한다). */
    openDeviceSettings: blockedBy === 'noBiometrics' ? () => void Linking.openSettings() : undefined,
    toggle: (next: boolean) => {
      if (!next) confirmOff();
      else if (status === 'reenroll') confirmReenroll();
      else startEnroll();
    },
  };
}
