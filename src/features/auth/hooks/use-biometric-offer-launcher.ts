import { usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { openSheet } from '@/shared/lib/open-sheet';

import { finishBiometricOffer, useBiometricOfferRequested } from '../model/biometric-follow-up';

const OFFER_PATH = '/biometric-offer';
/** 인증 시트가 사라지는 중에는 push가 무시되므로, 시트가 뜰 때까지 몇 번 재시도한다(공지 팝업과 같은 방식). */
const RETRY_MS = 1200;
const MAX_ATTEMPTS = 5;

/**
 * 로그인 영역 안에서 한 번만 마운트한다(`(tabs)` 레이아웃). 로그인 직후 등록 제안이 필요하면(`biometric-follow-up`) 제안 시트를 연다.
 * 끝내 띄우지 못하면 제안을 접는다(다음 로그인에 다시 제안). 공지 팝업은 제안이 끝날 때까지 기다린다.
 */
export function useBiometricOfferLauncher(): void {
  const requested = useBiometricOfferRequested();
  const pathname = usePathname();
  const shown = useRef(false);

  useEffect(() => {
    if (pathname === OFFER_PATH) shown.current = true;
  }, [pathname]);

  useEffect(() => {
    if (!requested) return;
    shown.current = false;
    let attempts = 0;
    const timer = setInterval(() => {
      if (shown.current) {
        clearInterval(timer);
        return;
      }
      if (attempts >= MAX_ATTEMPTS) {
        clearInterval(timer);
        finishBiometricOffer();
        return;
      }
      attempts += 1;
      void openSheet(OFFER_PATH);
    }, RETRY_MS);
    return () => clearInterval(timer);
  }, [requested]);
}
