import { create } from 'zustand';

import { accountHashOf } from '../../biometric/model/biometric-markers';

/**
 * 이 기기에 계정별로 남기는 비민감 표식(필수 공지 확인 등)의 계정 구분값. 메모리 전용이며 로그인마다 정한다.
 * 서버가 준 무작위 `analyticsId`(UUID)를 우선 쓴다. 없으면(이전 서버) 아이디 SHA-256 해시(`accountHashOf`, 아이디 원문을 남기지 않음),
 * 둘 다 없으면 `null`(호출자는 계정별 기록을 남기지 않는다).
 * `pending`: 해시 계산(비동기) 중. 로그인 상태는 이미 바뀌었으므로 키를 읽는 쪽(공지 팝업)은 끝날 때까지 기다린다.
 */
const useAccountKeyStore = create<{ key: string | null; pending: boolean }>()(() => ({ key: null, pending: false }));
/** 해시 계산 중에 로그아웃·다른 로그인이 오면 늦게 온 결과를 버린다. */
let generation = 0;

export const getAccountKey = (): string | null => useAccountKeyStore.getState().key;
export const isAccountKeyPending = (): boolean => useAccountKeyStore.getState().pending;
export const useAccountKeyPending = () => useAccountKeyStore((state) => state.pending);

export function setAccountKey(analyticsId: string | undefined, userId: string | null): void {
  const current = ++generation;
  if (analyticsId !== undefined) {
    useAccountKeyStore.setState({ key: analyticsId, pending: false });
    return;
  }
  useAccountKeyStore.setState({ key: null, pending: true });
  void accountHashOf(userId).then((hash) => {
    if (current === generation) useAccountKeyStore.setState({ key: hash, pending: false });
  });
}

export function clearAccountKey(): void {
  generation += 1;
  useAccountKeyStore.setState({ key: null, pending: false });
}
