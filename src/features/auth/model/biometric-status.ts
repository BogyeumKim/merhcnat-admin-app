import { create } from 'zustand';
import { combine } from 'zustand/middleware';

import { getSessionGeneration } from '@/shared/api/session-token';

import { biometricKey, type BiometricAvailability } from './biometric-key';
import { hasMarker, readOwner } from './biometric-markers';

/**
 * 이 기기의 생체 인증 로그인 상태(메모리 전용, 로그인 세션 동안). 설정 > 보안 행과 `/settings/biometric` 화면이 이 값 하나를 읽는다
 * (화면마다 따로 계산하지 않는다). 생체 인증 진입점은 네이티브 설정 하나뿐이라 웹에는 보내지 않는다(2026-12-03 사용자 결정).
 * - `on`: 이 계정이 이 기기에 등록함(주인 표식 일치 + "등록됨" 표식 + 키). 키가 실제로 유효한지는 프롬프트 없이 알 수 없어
 *   표식·키 존재로 판단한다(`biometric-key.ts`).
 * - `off`: 대상 계정이고 생체를 쓸 수 있지만 등록하지 않음.
 * - `reenroll`: 이 계정의 키가 무효화돼(생체 정보 변경) "재등록 대기" 표식이 있음. 서버 `biometricEnrolled`보다 앱 판단을 우선한다.
 * - `unavailable`: 대상이 아닌 계정(TOTP)이거나 기기에서 생체를 쓸 수 없음(미등록·OS 잠금).
 * 다른 계정이 남긴 표식·키(주인 해시 불일치)는 이 계정 상태로 보지 않는다(기기당 한 계정, 로그인 상태 맞추기가 정리).
 * `blocker`는 켤 수 없는 이유(설정 화면 안내)로, 상태와 별개로 계산한다(`on`이어도 생체가 잠겼을 수 있다).
 * `busy`는 등록·해제가 진행 중인지(직렬화 큐, `biometric-login.ts`): 설정 토글을 막는다.
 */
export type BiometricStatus = 'on' | 'off' | 'reenroll' | 'unavailable';
export type BiometricBlocker = 'notEligible' | 'noBiometrics' | 'lockedOut';

type State = {
  /** 로그인 완료 응답의 대상 여부. `null`이면 로그인 전이거나 아직 준비 전(계산하지 않는다). */
  eligible: boolean | null;
  /** 이 세션 계정의 구분값(아이디 해시, `accountHashOf`). 모르면 `null`. */
  account: string | null;
  /** 아직 계산 전이면 `null`. */
  status: BiometricStatus | null;
  blocker: BiometricBlocker | null;
  busy: boolean;
};

const initialState: State = { eligible: null, account: null, status: null, blocker: null, busy: false };

const useBiometricStatusStore = create(
  combine(initialState, (set) => ({
    actions: {
      begin: (eligible: boolean, account: string | null) => set({ eligible, account, status: null, blocker: null }),
      setStatus: (status: BiometricStatus, blocker: BiometricBlocker | null) => set({ status, blocker }),
      setBusy: (busy: boolean) => set({ busy }),
      reset: () => set({ eligible: null, account: null, status: null, blocker: null }),
    },
  })),
);

const store = () => useBiometricStatusStore.getState();

/** 겹친 계산 중 마지막 것만 반영한다(먼저 시작한 계산이 늦게 끝나 새 값을 덮지 않게). */
let refreshSeq = 0;

/**
 * 표식·주인·키·기기 가용성을 다시 읽어 상태를 계산한다. 등록·해제·로그인 후 상태 맞추기·설정 화면 진입·포그라운드 복귀 때 부른다.
 * 로그인 전(준비 전)이면 아무것도 하지 않고, 계산 중 로그아웃했으면(세션 세대 변경) 결과를 버린다. 예외를 던지지 않는다.
 */
export async function refreshBiometricStatus(): Promise<void> {
  const { eligible, account } = store();
  if (eligible === null) return;
  const generation = getSessionGeneration();
  const seq = ++refreshSeq;
  const [owner, enrolled, hasKey, reenrollPending, availability] = await Promise.all([
    readOwner(),
    hasMarker('enrolled'),
    biometricKey.hasKey().catch(() => false),
    hasMarker('reenrollPending'),
    biometricKey.availability().catch(() => 'unavailable' as const),
  ]);
  if (seq !== refreshSeq || generation !== getSessionGeneration() || store().eligible === null) return;

  const mine = account !== null && owner === account;
  const blocker = blockerOf(eligible, availability);
  const status = statusOf({ eligible, registered: mine && enrolled && hasKey, reenrollPending: mine && reenrollPending, blocker });
  store().actions.setStatus(status, blocker);
}

function blockerOf(eligible: boolean, availability: BiometricAvailability): BiometricBlocker | null {
  if (!eligible) return 'notEligible';
  if (availability === 'available') return null;
  return availability === 'lockedOut' ? 'lockedOut' : 'noBiometrics';
}

function statusOf(input: { eligible: boolean; registered: boolean; reenrollPending: boolean; blocker: BiometricBlocker | null }): BiometricStatus {
  if (!input.eligible) return 'unavailable';
  if (input.registered) return 'on';
  if (input.reenrollPending) return 'reenroll';
  return input.blocker ? 'unavailable' : 'off';
}

/**
 * 로그인 완료(`startBiometricFollowUp`): 이 세션 계정의 대상 여부와 구분값을 정한다. 계산은 상태 맞추기가 끝난 뒤 한다
 * (그 전에 계산하면 다른 계정이 남긴 표식이 잠깐 보일 수 있다).
 */
export const beginBiometricStatus = (eligible: boolean, account: string | null) => store().actions.begin(eligible, account);

/** 등록·해제의 대상: 지금 세션 계정과 대상 여부. 로그인 전이면 `eligible`이 `null`. */
export const getBiometricSession = () => {
  const { eligible, account } = store();
  return { eligible, account };
};

export const setBiometricBusy = (busy: boolean) => store().actions.setBusy(busy);

/** 로그아웃(`signOutLocally`). 진행 중인 등록·해제 표시(`busy`)는 큐가 끝날 때 스스로 내린다. */
export const resetBiometricStatus = () => store().actions.reset();

/** 설정 행·화면용: 상태, 켤 수 없는 이유, 등록·해제 진행 중. */
export const useBiometricStatus = () => useBiometricStatusStore((state) => state.status);
export const useBiometricBlocker = () => useBiometricStatusStore((state) => state.blocker);
export const useBiometricBusy = () => useBiometricStatusStore((state) => state.busy);
