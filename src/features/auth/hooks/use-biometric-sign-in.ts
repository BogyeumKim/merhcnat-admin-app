import { router } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';

import type { ApiError } from '@/shared/api/errors';
import { useRunOnce } from '@/shared/lib/use-run-once';

import { isBiometricLoginReady, type BiometricFallbackReason } from '../model/biometric-login';
import { useBiometricLogin } from '../mutations/use-biometric-login';

/** 앱 실행마다 한 번만 생체 프롬프트를 저절로 띄운다. 로그아웃 뒤 로그인 화면에서는 버튼으로만 시작한다. */
let autoStarted = false;

type Options = {
  /** 세션 종료 안내가 떠 있으면 저절로 시작하지 않는다(안내를 먼저 읽게). */
  suspended: boolean;
  onError: (error: ApiError) => void;
};

/**
 * 로그인 화면의 생체 로그인: 이 기기에 등록돼 있으면 버튼을 보이고 실행 직후 한 번 자동으로 프롬프트를 띄운다.
 * 비밀번호 로그인은 항상 함께 쓸 수 있다. 비밀번호로 가야 하는 경우(OS 잠금, 생체 정보 변경, 서버 거부)는 안내 문구(`notice`)를 남기고
 * 버튼을 감춘다(키를 지웠거나 OTP가 필요해 다시 눌러도 소용없음). 서버 차단 오류는 `onError`(로그인 오류 표시기)로 보낸다.
 */
export function useBiometricSignIn({ suspended, onError }: Options) {
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<BiometricFallbackReason | null>(null);
  const runOnce = useRunOnce();

  const login = useBiometricLogin({
    onMutate: () => setNotice(null),
    onSuccess: (result) => {
      switch (result.status) {
        case 'TEMP_PASSWORD_REQUIRED':
          router.push('/temp-password');
          break;
        case 'USE_PASSWORD':
          setNotice(result.reason);
          // 다시 시도해 볼 만한 실패(인식 실패·일시적으로 쓸 수 없음)는 버튼을 남긴다.
          void isBiometricLoginReady().then(setReady);
          break;
        // 로그인 완료는 라우트 가드가 홈으로 보낸다. 취소는 아무것도 하지 않는다(비밀번호 폼이 그대로 있다).
        case 'AUTHENTICATED':
        case 'CANCELLED':
          break;
      }
    },
    onError,
  });

  const start = () => runOnce((done) => login.mutate(undefined, { onSettled: done }));

  // 등록 여부를 읽은 뒤의 처리. 효과가 아니라 이벤트라 렌더마다 바뀌는 `start`를 의존성에 두지 않는다.
  const onReadyChecked = useEffectEvent((isReady: boolean) => {
    setReady(isReady);
    if (isReady && !suspended && !autoStarted) {
      autoStarted = true;
      start();
    }
  });

  // 마운트와 세션 종료 안내를 닫았을 때 판단한다.
  useEffect(() => {
    let active = true;
    void isBiometricLoginReady().then((isReady) => {
      if (active) onReadyChecked(isReady);
    });
    return () => {
      active = false;
    };
  }, [suspended]);

  return {
    /** 생체 로그인 버튼을 보일지. */
    available: ready,
    pending: login.isPending,
    notice,
    start,
    dismissNotice: () => setNotice(null),
  };
}
