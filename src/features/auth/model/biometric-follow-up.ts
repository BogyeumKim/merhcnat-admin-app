import { create } from 'zustand';
import { combine } from 'zustand/middleware';

import { getSessionGeneration } from '@/shared/api/session-token';

import { enrollBiometric, reconcileBiometric } from './biometric-login';
import type { Authenticated } from './schemas';

/**
 * 로그인 직후 생체 인증 후속 작업의 진행 상태(메모리 전용, 저장하지 않음).
 * - `idle`: 할 일 없음(또는 끝남). 로그인 후 공지 팝업은 이 상태가 될 때까지 기다린다(시트·프롬프트가 겹치지 않게).
 * - `checking`: 서버 상태와 로컬 키를 맞추는 중, 또는 대화상자 없는 재등록 프롬프트가 떠 있음.
 * - `offer`: 등록 제안 시트를 띄울 차례(`useBiometricOfferLauncher`).
 * `eligible`은 이 세션 계정이 생체 로그인 대상(메시지 코드 계정)인지로, 설정 화면이 토글을 보일지 정한다.
 */
type FollowUp = 'idle' | 'checking' | 'offer';

const initialState: { followUp: FollowUp; eligible: boolean } = { followUp: 'idle', eligible: false };

const useBiometricFollowUpStore = create(
  combine(initialState, (set) => ({
    actions: {
      begin: (eligible: boolean) => set({ followUp: 'checking', eligible }),
      setFollowUp: (followUp: FollowUp) => set({ followUp }),
      reset: () => set(initialState),
    },
  })),
);

const actions = () => useBiometricFollowUpStore.getState().actions;

/**
 * 로그인 완료(`completeSignIn`)마다 한 번: 로컬 키를 서버 상태에 맞추고 제안·재등록을 진행한다. 예외를 던지지 않는다.
 * 그사이 로그아웃했으면(세션 세대 변경) 결과를 버린다.
 */
export function startBiometricFollowUp(state: Authenticated['biometric']) {
  actions().begin(state.eligible);
  const generation = getSessionGeneration();
  const isCurrent = () => generation === getSessionGeneration();

  void (async () => {
    const next = await reconcileBiometric(state).catch(() => 'none' as const);
    if (!isCurrent()) return;
    if (next === 'offer') {
      actions().setFollowUp('offer');
      return;
    }
    // 이전에 등록했던 사용자: 대화상자 없이 프롬프트 한 번으로 다시 등록한다. 실패(잠금 등)하면 표식이 남아 다음 로그인에서 다시 시도한다.
    if (next === 'reenroll') await enrollBiometric().catch(() => 'failed' as const);
    if (isCurrent()) actions().setFollowUp('idle');
  })();
}

/** 등록 제안 시트가 닫힘(어떤 버튼이든). */
export const finishBiometricOffer = () => actions().setFollowUp('idle');

/** 로그아웃(`signOutLocally`). */
export const resetBiometricFollowUp = () => actions().reset();

/** 공지 팝업 등 다른 로그인 후 화면이 기다려야 하는가. */
export const useBiometricFollowUpPending = () => useBiometricFollowUpStore((store) => store.followUp !== 'idle');

export const useBiometricOfferRequested = () => useBiometricFollowUpStore((store) => store.followUp === 'offer');

/** 이 세션 계정이 생체 로그인 대상인가(설정 토글). */
export const useBiometricEligible = () => useBiometricFollowUpStore((store) => store.eligible);
