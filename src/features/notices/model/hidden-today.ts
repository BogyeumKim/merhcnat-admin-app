import { z } from 'zod';

import { todayIsoDate } from '@/shared/lib/iso-date';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

const stateSchema = z.object({ date: z.string(), ids: z.array(z.string()) });

/** 오늘 숨긴 공지 id 목록. 이전 날짜에 저장된 목록은 빈 것으로 간주한다. 공지 id는 개인정보가 아니다. */
function readHiddenToday(): string[] {
  const raw = storage.getString(STORAGE_KEYS.noticeHiddenToday);
  if (raw === null) return [];
  try {
    const state = stateSchema.safeParse(JSON.parse(raw));
    return state.success && state.data.date === todayIsoDate() ? state.data.ids : [];
  } catch {
    return [];
  }
}

/** 오늘 숨긴 공지 id 집합. 확인할 공지가 여러 개여도 저장소는 한 번만 읽고 이 집합으로 비교한다. */
export const getHiddenTodayIds = (): Set<string> => new Set(readHiddenToday());

/** "오늘 하루 보지 않기": 다음 날까지 로그인을 거쳐도 공지가 다시 나타나지 않는다. 여러 공지를 한 번의 읽기·쓰기로 저장한다. */
export function hideToday(ids: readonly string[]): void {
  const hidden = getHiddenTodayIds();
  const added = ids.filter((id) => !hidden.has(id));
  if (added.length === 0) return;
  storage.setString(STORAGE_KEYS.noticeHiddenToday, JSON.stringify({ date: todayIsoDate(), ids: [...hidden, ...added] }));
}
