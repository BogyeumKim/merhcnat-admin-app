import { create } from 'zustand';
import { combine } from 'zustand/middleware';

import { getSessionGeneration } from '@/shared/api/session-token';

import { disableBiometric, reconcileBiometric } from './biometric-login';
import { accountHashOf } from './biometric-markers';
import { beginBiometricStatus, refreshBiometricStatus, resetBiometricStatus } from './biometric-status';
import type { Authenticated } from '../../shared/model/schemas';

/**
 * 로그인 직후 생체 인증 후속 작업의 진행 상태(메모리 전용, 저장하지 않음).
 * - `idle`: 할 일 없음(또는 끝남). 로그인 후 공지 팝업은 이 상태가 될 때까지 기다린다(시트·프롬프트가 겹치지 않게).
 * - `checking`: 서버 상태와 로컬 키를 맞추는 중.
 * - `offer`: 등록 제안 시트를 띄울 차례(`useBiometricOfferLauncher`). `kind`가 `reenroll`이면 같은 시트의 재등록 안내 변형이다
 *   (키 무효화 뒤: "생체 정보가 바뀌었어요" + [다시 등록하기]/[나중에]), `foreignKey`면 다른 키 안내 변형이다(서버에 등록된 키가
 *   이 기기 키가 아님: "이 기기에서 등록하지 않은 생체 키가 있어요"). `generation`은 시트를 정한 로그인 세션 세대다.
 */
type FollowUp = { step: 'idle' } | { step: 'checking' } | { step: 'offer'; kind: BiometricOfferKind; generation: number };
export type BiometricOfferKind = 'offer' | 'reenroll' | 'foreignKey';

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
 * 로그인 완료(`completeSignIn`)마다 한 번: 계정 구분값(아이디 해시)을 정하고, 로컬 키를 서버 상태·계정에 맞춘 뒤 제안·재등록 안내를 정한다.
 * 예외를 던지지 않는다. 그사이 로그아웃했으면(세션 세대 변경) 결과를 버린다. 상태(`biometric-status`)는 맞춘 뒤에 계산한다
 * (그 전에 계산하면 다른 계정이 남긴 표식이 잠깐 보일 수 있다).
 * `userId`: 서버 응답 아이디(없으면 입력한 아이디).
 */
export function startBiometricFollowUp(state: Authenticated['biometric'], userId: string | null) {
  store().actions.setFollowUp({ step: 'checking' });
  const generation = getSessionGeneration();
  const isCurrent = () => generation === getSessionGeneration();

  void (async () => {
    const account = await accountHashOf(userId);
    if (!isCurrent()) return;
    beginBiometricStatus(state.eligible, account);
    const next = await reconcileBiometric(state, account).catch(() => 'none' as const);
    if (!isCurrent()) return;
    await refreshBiometricStatus();
    store().actions.setFollowUp(next === 'none' ? { step: 'idle' } : { step: 'offer', kind: next, generation });
  })();
}

/**
 * 등록 제안 시트가 닫힘(어떤 버튼·스와이프든). `turnOff`: 재등록 안내에서 다시 등록하지 않고 닫음(다른 키 안내는 닫아도 해제하지 않는다, 2026-12-06)([나중에], 스와이프, 프롬프트 실패,
 * 본인 확인 취소).
 * 이때 서버 등록을 해제하고 표식을 지워 상태를 '사용 안 함'으로 맞춘다(백그라운드, 실패하면 재등록 대기가 남아 다음 로그인에 다시 안내).
 * 로그아웃으로 시트가 사라진 경우(후속 작업이 이미 초기화됐거나 세션 세대가 바뀜)에는 해제를 보내지 않는다.
 */
export function finishBiometricOffer(turnOff = false) {
  const { followUp } = store();
  const sameSession = followUp.step === 'offer' && followUp.generation === getSessionGeneration();
  if (followUp.step === 'offer') store().actions.setFollowUp({ step: 'idle' });
  if (turnOff && sameSession) void disableBiometric().catch(() => undefined);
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
