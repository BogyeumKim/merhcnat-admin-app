import { z } from 'zod';

import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

const stateSchema = z.record(z.string(), z.array(z.string()));
/** 계정마다 남기는 최근 확인 수. 공지 id는 바뀌면 새로 쌓이므로 오래된 것부터 버린다. */
const MAX_IDS_PER_ACCOUNT = 50;

function readState(): Record<string, string[]> {
  const raw = storage.getString(STORAGE_KEYS.noticeAcknowledged);
  if (raw === null) return {};
  try {
    const state = stateSchema.safeParse(JSON.parse(raw));
    return state.success ? state.data : {};
  } catch {
    return {};
  }
}

/**
 * 이 계정이 [확인]한 필수 공지 id(앱에 저장, 2026-12-13 사용자 결정: 서버 계약에 확인 API가 없다).
 * 계정 구분값이 없으면(`analyticsId`·아이디 모두 모름) 빈 집합: 매 로그인 다시 보인다. 로그아웃해도 지우지 않는다.
 */
export const getAcknowledgedIds = (account: string | null): Set<string> => new Set(account === null ? [] : (readState()[account] ?? []));

/** 필수 공지 하나를 [확인]했다: 같은 id는 이 계정에 다시 띄우지 않는다(새 id는 띄운다). 계정 구분값이 없으면 남기지 않는다. */
export function acknowledgeNotice(account: string | null, id: string): void {
  if (account === null) return;
  const state = readState();
  const ids = (state[account] ?? []).filter((known) => known !== id);
  storage.setString(STORAGE_KEYS.noticeAcknowledged, JSON.stringify({ ...state, [account]: [...ids, id].slice(-MAX_IDS_PER_ACCOUNT) }));
}
