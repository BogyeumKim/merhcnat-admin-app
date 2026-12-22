import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useErrorPresenter } from '@/shared/lib/use-error-presenter';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { showErrorToast, showSuccessToast } from '@/shared/ui/toast';

import { useBeginStepUp } from '../../step-up/hooks/use-begin-step-up';
import { clearStepUpFlow, isStepUpCurrent, useStepUpFlowState } from '../../step-up/model/step-up-store';
import { finishBiometricOffer, useBiometricOfferKind } from '../model/biometric-follow-up';
import { declineBiometricOffer, type BiometricEnrollResult } from '../model/biometric-login';
import { useEnrollBiometric } from '../mutations/use-biometric-enrollment';

/** 등록 완료 표시를 보이는 시간. */
const ENROLLED_HOLD_MS = 900;

/**
 * 등록 제안 시트의 동작. 변형(`kind`)은 셋이다.
 * - `offer`(처음 제안): [등록하기] · [나중에](다음 로그인에 다시 제안) · [다시 보지 않기](이 기기에 기억, 설정에서 직접 켤 수 있음).
 * - `reenroll`(키 무효화 뒤 재등록 안내), `foreignKey`(서버에 등록된 키가 이 기기 키가 아님): [다시 등록하기] · [나중에].
 *   `reenroll`은 다시 등록하지 않고 닫히면(나중에·스와이프·등록 실패·본인 확인 취소) 서버 등록을 해제하고 표식을 지워 '사용 안 함'으로 맞춘다
 *   (`finishBiometricOffer(true)`). 은행 앱처럼 꺼진 채로 두고 사용자가 설정에서 켠다.
 *   `foreignKey`는 닫아도 아무것도 지우지 않는다: 다른 기기의 키를 닫기 한 번으로 해제하지 않는다(2026-12-06 사용자 결정 B). 표식이 남아 다음 로그인에 다시 안내하고,
 *   바꾸는 길은 [다시 등록하기](서버가 공개키를 덮어씀)뿐이다.
 * [등록하기]는 생체 프롬프트 한 번(비밀번호 재입력 없음). 로그인 뒤 300초가 지나 서버가 본인 확인을 요구하면(`stepUpRequired`)
 * 같은 시트가 본인 확인(인증번호) 화면으로 바뀌고, 확인되면 바로 등록(프롬프트)으로 잇는다. 본인 확인 전 프롬프트를 닫으면(취소)
 * 시트를 그대로 두어 다시 고를 수 있고, 본인 확인 뒤에는 등록이 어떻게 끝나든 시트를 닫는다(취소면 꺼진 채로).
 * 시트가 어떻게 닫히든 후속 작업과 본인 확인 상태를 끝낸다(공지 팝업이 이어진다).
 */
export function useBiometricOffer() {
  const { t } = useTranslation();
  const kind = useBiometricOfferKind();
  const flow = useStepUpFlowState();
  // 이 로그인 세션에서 시작한 본인 확인만 그린다(이전 세션의 늦은 응답이 남아 있어도 보이지 않게).
  const stepUp = flow && isStepUpCurrent(flow) ? flow : null;
  const runOnce = useRunOnce();
  /** 등록에 성공했거나 진행 중: 닫혀도 끄지 않는다(진행 중인 등록과 서버 해제가 겹치지 않게). */
  const keepRef = useRef(false);
  const [enrolled, setEnrolled] = useState(false);
  const close = () => navigateOnce(() => router.back());
  const failed = () => {
    keepRef.current = false;
    showErrorToast({ id: 'biometric-enroll', title: t('auth.biometricLogin.enrollFailed') });
  };
  const presentError = useErrorPresenter({ onInline: failed });
  const beginStepUp = useBeginStepUp();

  const handleResult = (result: BiometricEnrollResult, afterStepUp: boolean) => {
    switch (result) {
      case 'enrolled':
        showSuccessToast({ id: 'biometric-enrolled', title: t('auth.biometricLogin.enrolled') });
        setEnrolled(true);
        return;
      case 'cancelled':
        keepRef.current = false;
        if (afterStepUp) close();
        return;
      case 'stepUpRequired':
        keepRef.current = false;
        if (afterStepUp) {
          failed();
          close();
          return;
        }
        // 본인 확인 상태가 store에 들어오면 이 시트가 본인 확인 화면으로 바뀐다(따로 할 화면 동작 없음).
        beginStepUp.begin(() => undefined);
        return;
      case 'lockedOut':
      case 'unavailable':
      case 'failed':
        failed();
        close();
        return;
    }
  };

  const enroll = useEnrollBiometric({
    onMutate: () => {
      keepRef.current = true;
    },
  });

  // 체크 표시를 잠깐 보인 뒤 닫는다. 그 전에 사용자가 닫으면 타이머를 지운다(아래 화면까지 닫지 않게).
  useEffect(() => {
    if (!enrolled) return;
    const timer = setTimeout(() => navigateOnce(() => router.back()), ENROLLED_HOLD_MS);
    return () => clearTimeout(timer);
  }, [enrolled]);

  // 스와이프·뒤로가기로 닫혀도 같다: 화면이 사라지면 본인 확인 상태와 후속 작업이 끝난다.
  useEffect(
    () => () => {
      clearStepUpFlow();
      finishBiometricOffer(kind === 'reenroll' && !keepRef.current);
    },
    [kind],
  );

  /** 본인 확인 뒤에는 서버·네트워크 오류로 끝나도 시트를 닫는다(설정의 본인 확인 시트와 같게). 그 전에는 시트를 두어 다시 고르게 한다. */
  const register = (afterStepUp: boolean) =>
    runOnce((done) =>
      enroll.mutate(undefined, {
        onSuccess: (result) => handleResult(result, afterStepUp),
        onError: (error) => {
          keepRef.current = false;
          presentError(error);
          if (afterStepUp) close();
        },
        onSettled: done,
      }),
    );

  return {
    kind,
    /** 등록이 끝나 시트가 곧 닫힌다: 체크 표시를 보이고 버튼을 막는다. */
    enrolled,
    /** 본인 확인 중이면 그 수단 목록과 다시 그릴 키(`flowId`). 시트가 본인 확인 화면을 그린다. */
    stepUp,
    pending: enroll.isPending || beginStepUp.pending,
    register: () => register(false),
    /** 본인 확인 성공: 그 로그인 세션이 이어질 때만 바로 등록한다. */
    onStepUpVerified: () => {
      if (stepUp) register(true);
    },
    later: close,
    never: () => {
      // 링크에는 비활성 상태가 없다: 등록 중에는 무시한다.
      if (enroll.isPending || beginStepUp.pending || enrolled) return;
      declineBiometricOffer();
      close();
    },
  };
}
