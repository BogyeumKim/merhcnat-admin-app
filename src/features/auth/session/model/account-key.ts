import { accountHashOf } from '../../biometric/model/biometric-markers';

/**
 * 이 기기에 계정별로 남기는 비민감 표식(필수 공지 확인 등)의 계정 구분값. 메모리 전용이며 로그인마다 정한다.
 * 서버가 준 무작위 `analyticsId`(UUID)를 우선 쓴다. 없으면(이전 서버) 아이디 SHA-256 해시(`accountHashOf`, 아이디 원문을 남기지 않음),
 * 둘 다 없으면 `null`(호출자는 계정별 기록을 남기지 않는다).
 */
let accountKey: string | null = null;
/** 해시 계산(비동기) 중에 로그아웃·다른 로그인이 오면 늦게 온 결과를 버린다. */
let generation = 0;

export const getAccountKey = (): string | null => accountKey;

export function setAccountKey(analyticsId: string | undefined, userId: string | null): void {
  const current = ++generation;
  accountKey = analyticsId ?? null;
  if (accountKey !== null) return;
  void accountHashOf(userId).then((hash) => {
    if (current === generation) accountKey = hash;
  });
}

export function clearAccountKey(): void {
  generation += 1;
  accountKey = null;
}
