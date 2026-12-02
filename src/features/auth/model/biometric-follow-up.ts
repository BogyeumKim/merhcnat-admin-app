import { create } from 'zustand';
import { combine } from 'zustand/middleware';

import { getSessionGeneration } from '@/shared/api/session-token';

import { disableBiometric, reconcileBiometric } from './biometric-login';
import { beginBiometricStatus, refreshBiometricStatus, resetBiometricStatus } from './biometric-status';
import type { Authenticated } from './schemas';

/**
 * 로그인 직후 생체 인증 후속 작업의 진행 상태(메모리 전용, 저장하지 않음).
 * - `idle`: 할 일 없음(또는 끝남). 로그인 후 공지 팝업은 이 상태가 될 때까지 기다린다(시트·프롬프트가 겹치지 않게).
 * - `checking`: 서버 상태와 로컬 키를 맞추는 중.
 * - `offer`: 등록 제안 시트를 띄울 차례(`useBiometricOfferLauncher`). `kind`가 `reenroll`이면 같은 시트의 재등록 안내 변형이다
 *   (키 무효화 뒤: "생체 정보가 바뀌었어요" + [다시 등록하기]/[나중에]).
 */
type FollowUp = { step: 'idle' } | { step: 'checking' } | { step: 'offer'; kind: BiometricOfferKind };
export type BiometricOfferKind = 'offer' | 'reenroll';

const initialState: { followUp: FollowUp } = { followUp: { step: 'idle' } };

const useBiometricFollowUpStore = create(
  combine(initialState, (set) => ({
    actions: {
      setFollowUp: (followUp: FollowUp) => set({ followUp }),
      reset: () => set(initialState),
    },
  })),
);

const store = () => useBiometricFollowUpStore.getState();

/**
 * 로그인 완료(`completeSignIn`)마다 한 번: 로컬 키를 서버 상태에 맞추고 제안·재등록 안내를 정한다. 예외를 던지지 않는다.
 * 그사이 로그아웃했으면(세션 세대 변경) 결과를 버린다. 끝나면 상태(`biometric-status`)를 다시 계산한다.
 */
export function startBiometricFollowUp(state: Authenticated['biometric']) {
  store().actions.setFollowUp({ step: 'checking' });
  beginBiometricStatus(state.eligible);
  const generation = getSessionGeneration();

  void (async () => {
    const next = await reconcileBiometric(state).catch(() => 'none' as const);
    if (generation !== getSessionGeneration()) return;
    await refreshBiometricStatus();
    store().actions.setFollowUp(next === 'none' ? { step: 'idle' } : { step: 'offer', kind: next });
  })();
}

/**
 * 등록 제안 시트가 닫힘(어떤 버튼·스와이프든). `turnOff`: 재등록 안내에서 다시 등록하지 않고 닫음([나중에], 스와이프, 등록 실패).
 * 이때 서버 등록을 해제하고 표식을 지워 상태를 '사용 안 함'으로 맞춘다(백그라운드, 실패하면 재등록 대기가 남아 다음 로그인에 다시 안내).
 */
export function finishBiometricOffer(turnOff = false) {
  store().actions.setFollowUp({ step: 'idle' });
  if (turnOff) void disableBiometric().catch(() => undefined);
}

/** 로그아웃(`signOutLocally`). */
export function resetBiometricFollowUp() {
  store().actions.reset();
  resetBiometricStatus();
}

/** 공지 팝업 등 다른 로그인 후 화면이 기다려야 하는가. */
export const useBiometricFollowUpPending = () => useBiometricFollowUpStore((s) => s.followUp.step !== 'idle');

export const useBiometricOfferRequested = () => useBiometricFollowUpStore((s) => s.followUp.step === 'offer');

/** 제안 시트가 그릴 변형. 시트가 떠 있는 동안 유지된다(닫힐 때 `idle`). */
export const useBiometricOfferKind = () =>
  useBiometricFollowUpStore((s): BiometricOfferKind => (s.followUp.step === 'offer' ? s.followUp.kind : 'offer'));
