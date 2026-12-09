import { create } from 'zustand';
import { combine } from 'zustand/middleware';

import { getSessionGeneration } from '@/shared/api/session-token';

import type { ChallengeOption } from '../../shared/model/schemas';

/**
 * 진행 중인 생체 등록 본인 확인(step-up). 서버가 준 수단(마스킹된 수신처)만 두며 비밀 값은 없다. 메모리 전용이고 저장·로그하지 않는다.
 * `flowId`는 시작(재시작 포함)마다 바뀌어 화면이 첫 단계부터 다시 그리게 한다. `generation`은 시작한 로그인 세션 세대로,
 * 로그아웃 뒤 늦게 온 결과가 등록으로 이어지지 않게 한다. 시트가 닫히거나 로그아웃하면 지운다.
 */
type StepUpFlow = { methods: ChallengeOption[]; flowId: number; generation: number };

const initialState: { flow: StepUpFlow | null; nextId: number } = { flow: null, nextId: 1 };

const useStepUpStore = create(
  combine(initialState, (set) => ({
    actions: {
      start: (methods: ChallengeOption[], generation: number) =>
        set((state) => ({ flow: { methods, flowId: state.nextId, generation }, nextId: state.nextId + 1 })),
      clear: () => set({ flow: null }),
    },
  })),
);

export const useStepUpFlowState = () => useStepUpStore((state) => state.flow);

/**
 * `generation`: step-up 시작 **요청을 보낼 때** 읽은 세션 세대. 응답 시점에 읽으면, 로그아웃 뒤 다른 계정이 로그인한 세션(로그인은 세대를
 * 올리지 않음)에 이전 계정의 늦은 응답이 붙을 수 있다. 호출자는 응답 때 세대가 바뀌었으면 이 함수를 부르지 않는다.
 */
export const startStepUpFlow = (methods: ChallengeOption[], generation: number) => useStepUpStore.getState().actions.start(methods, generation);

export const clearStepUpFlow = () => useStepUpStore.getState().actions.clear();

/** 이 흐름을 시작한 로그인 세션이 아직 이어지는가. */
export const isStepUpCurrent = (flow: StepUpFlow) => flow.generation === getSessionGeneration();
