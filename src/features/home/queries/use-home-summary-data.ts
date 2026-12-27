import { useQuery } from '@tanstack/react-query';

import { useCurrentLanguage } from '@/shared/i18n';

import { homeQueryKeys } from './query-keys';
import { fetchHomeSummary } from '../api/home-api';

/** 홈 수치는 매장 운영 중 자주 바뀌므로 1분 뒤 오래된 것으로 본다(화면을 새로 열 때 다시 받는 기준). */
const HOME_SUMMARY_STALE_MS = 60 * 1000;

/** 홈 수치 데이터. 갱신 중이거나 갱신이 실패해도 캐시된 데이터를 화면에 유지한다. */
export function useHomeSummaryData() {
  const language = useCurrentLanguage();
  // 언어를 바꾸면 새 키라 다시 받는 동안 로딩 카드가 보인다. 이전 데이터를 자리표시로 남기지 않는다(`dataUpdatedAt`이 0이라 날짜가 1970년이 됐다).
  return useQuery({
    queryKey: homeQueryKeys.summary(language),
    queryFn: ({ signal }) => fetchHomeSummary(signal),
    staleTime: HOME_SUMMARY_STALE_MS,
    // 앱으로 돌아와도 금액을 저절로 바꾸지 않는다(2026-12-27 사용자 결정): 받은 시각("HH:mm 기준")을 보고 사용자가 새로고침한다.
    refetchOnWindowFocus: false,
  });
}
