import { router } from 'expo-router';
import { useState } from 'react';

import type { ErrorCode } from '@/shared/api/errors';
import { useTranslation } from '@/shared/i18n';
import { commitAutofill } from '@/shared/lib/autofill';
import { openSheet } from '@/shared/lib/open-sheet';
import { useRunOnce } from '@/shared/lib/use-run-once';
import { showInfoToast } from '@/shared/ui/toast';
import { useAnnounce } from '@/shared/ui/use-announce';

import { isNotifiedFallback } from '../../biometric/model/biometric-login';
import { useBiometricVerify } from '../../biometric/mutations/use-biometric-verify';
import { acknowledgeSessionEnded, useSessionEnded } from '../../session/model/session-store';
import { useAuthErrorPresenter } from '../../shared/hooks/use-auth-error-presenter';
import type { BiometricChallenge, LoginResult } from '../../shared/model/schemas';
import { useLogin } from '../mutations/use-login';

/**
 * 로그인 화면의 동작: 한 번에 하나만 제출, 실패 표시, 서버가 요구하면 인증 단계로 이동.
 * `passwordResetKey`: 비밀번호 거부 때마다 바뀌어 비밀번호만 비우고 그 칸에 포커스한다(아이디 유지).
 * 네트워크 오류·타임아웃은 공용 오류 토스트(`error:<code>`, 자동으로 사라짐)로 알리고 입력값은 그대로 둔다. 사용자는 [로그인]을 다시 누른다.
 * 로그인 화면을 떠난 인증 흐름(2단계 인증, 로그인 전 비밀번호 변경)이 성공 없이 끝나 돌아와도 아이디·비밀번호는 그대로 둔다.
 */
export function useSignIn() {
  const { t } = useTranslation();
  // 오류는 코드로만 보관하고 문장은 렌더 때 번역한다: 언어를 바꾸면 표시 중인 오류도 다시 번역된다.
  const [formErrorCode, setFormErrorCode] = useState<ErrorCode | null>(null);
  const [rejectedCount, setRejectedCount] = useState(0);
  const runOnce = useRunOnce();
  const sessionEnded = useSessionEnded();

  const formError = formErrorCode ? t(`errors.${formErrorCode}`) : null;
  useAnnounce(formError);

  const presentInline = useAuthErrorPresenter({
    onInline: (error) => {
      setFormErrorCode(error.code);
      if (error.code === 'INVALID_CREDENTIALS') setRejectedCount((count) => count + 1);
    },
  });

  const login = useLogin({
    onMutate: () => setFormErrorCode(null),
    // 네트워크 오류·타임아웃은 공용 표시기가 오류 토스트로 보낸다(입력값 유지).
    onError: presentInline,
  });

  // 생체 단계 실패(차단·네트워크 등)도 로그인과 같은 표시기로 보여준다. 사용자는 [로그인]을 다시 누른다.
  const biometricVerify = useBiometricVerify({ onError: presentInline });

  /**
   * 생체 키가 등록된 메시지 코드 계정: 인증번호 대신 생체로 확인한다(프롬프트의 취소 버튼이 [인증번호로 받기]).
   * 생체가 취소·실패·잠기면 같은 challenge로 인증번호 시트를 연다. 사용자가 고른 취소·키 없음(블록 무시)이 아니면 이유를 짧게 알린다.
   */
  const verifyBiometricOrCode = async (challenge: BiometricChallenge) => {
    const outcome = await biometricVerify.mutateAsync(challenge).then(({ result }) => result, () => null);
    if (!outcome) return;
    if (outcome.status === 'TEMP_PASSWORD_REQUIRED') router.push('/temp-password');
    if (outcome.status !== 'USE_CODE') return;
    if (isNotifiedFallback(outcome.reason)) {
      showInfoToast({ id: 'biometric-fallback', title: t(`auth.biometricLogin.fallback.${outcome.reason}`) });
    }
    await openSheet('/verify');
  };

  /**
   * 로그인 결과에 따른 이동. 비밀번호는 일부러 입력란에 남긴다: OS 비밀번호 관리자(Google / Samsung Pass / iCloud Keychain)가
   * 이를 읽어 저장을 제안한다. 먼저 지우면 저장할 내용이 없어진다. 인증이 성공 없이 끝나 돌아와도 값은 유지한다.
   * Android는 이동 전에 자동 완성 세션을 commit한다(`commitAutofill`): 인증번호 칸이 같은 세션에 요청을 보내면 저장이 건너뛰어진다.
   * 임시비밀번호는 곧 바뀌므로 commit하지 않는다(저장 제안 없음). 새 비밀번호로 다음에 로그인할 때 저장을 제안한다.
   * `openSheet`가 띄우기 전에 입력란을 블러하므로 시트가 닫혀도 비밀번호 칸에 포커스·키보드가 돌아오지 않는다.
   */
  const routeAfterLogin = async (result: LoginResult) => {
    switch (result.status) {
      case 'CHALLENGE_REQUIRED':
        commitAutofill();
        if (result.biometric) await verifyBiometricOrCode(result.biometric);
        else await openSheet('/verify');
        return;
      // 임시비밀번호: 새 비밀번호를 등록하기 전에는 홈으로 갈 수 없다.
      case 'TEMP_PASSWORD_REQUIRED':
        router.push('/temp-password');
        return;
      // 로그인 완료는 라우트 그룹이 바뀌어 `Stack.Protected`가 홈으로 보낸다.
      case 'AUTHENTICATED':
        commitAutofill();
        return;
    }
  };

  // 잠금은 실패하면 바로, 성공하면 다음 화면으로 이동을 시작한 뒤에 푼다: 인증 시트를 띄우기 전 블러 대기 동안
  // (`reset()`으로 버튼은 다시 활성화된다) 두 번째 탭이 로그인을 또 보내 challenge를 새로 만들지 않게 한다.
  // `reset()`은 호출이 끝나는 즉시 mutation 변수(비밀번호)를 메모리에서 버린다.
  function submit(input: { userId: string; password: string }) {
    runOnce((done) => {
      login.mutate(input, {
        onSuccess: (result) => void routeAfterLogin(result).finally(done),
        onError: done,
        onSettled: () => {
          login.reset();
          biometricVerify.reset();
        },
      });
    });
  }

  return {
    pending: login.isPending || biometricVerify.isPending,
    formError,
    passwordResetKey: rejectedCount,
    sessionEnded,
    submit,
    /** 사용자가 입력을 고치기 시작함: 폼 오류를 닫는다. */
    dismissFormError: () => setFormErrorCode(null),
    acknowledgeSessionEnded,
  };
}
