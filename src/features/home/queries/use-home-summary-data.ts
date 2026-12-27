import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { useCurrentLanguage } from '@/shared/i18n';

import { homeQueryKeys } from './query-keys';
import { fetchHomeSummary } from '../api/home-api';

/** 홈 수치는 매장 운영 중 자주 바뀌므로 1분 뒤 오래된 것으로 본다. 앱이 포그라운드로 돌아오면(`focusManager`) 다시 가져온다. */
const HOME_SUMMARY_STALE_MS = 60 * 1000;

/**
 * 홈 수치 데이터. 갱신 중이거나 갱신이 실패해도 캐시된 데이터를 화면에 유지한다.
 * 탭 화면은 떠난 뒤에도 마운트돼 있어, 보이는 동안만 구독해야 돌아올 때 1분이 지난 값을 다시 받는다(TanStack Query React Native 문서의 `subscribed: isFocused`).
 */
export function useHomeSummaryData() {
  const language = useCurrentLanguage();
  const subscribed = useIsFocused();
  // 언어를 바꾸면 새 키라 다시 받는 동안 로딩 카드가 보인다. 이전 데이터를 자리표시로 남기지 않는다(`dataUpdatedAt`이 0이라 날짜가 1970년이 됐다).
  return useQuery({
    queryKey: homeQueryKeys.summary(language),
    queryFn: ({ signal }) => fetchHomeSummary(signal),
    staleTime: HOME_SUMMARY_STALE_MS,
    subscribed,
  });
}
