import { useCapabilities } from '@/features/auth';
import { openWebTabFromHome, WEB_PATHS } from '@/features/web-tabs';
import { useTranslation } from '@/shared/i18n';

import { formatAmount } from '../model/format';
import { homeScopeOf } from '../model/home-scope';
import { useHomeSummaryData } from '../queries/use-home-summary-data';

/**
 * 설정 맨 위 계정 카드의 내용: 홈 이름표와 같은 값(상호, 여러 가맹점 계정은 "전체 가맹점" + 수)과 같은 이동(웹 가맹점 정보).
 * 홈 요약 캐시를 함께 쓰므로 보통 요청이 늘지 않는다. 모든 계정이 같은 두 줄이고, 못 받은 값은 "-"다. 아이디는 보이지 않는다.
 */
export function useStoreIdentity() {
  const { t } = useTranslation();
  const { data: summary } = useHomeSummaryData();
  const all = homeScopeOf(useCapabilities()) === 'all';
  const count = summary?.merchantCount;

  return {
    title: all ? t('home.scopeAll') : (summary?.storeName ?? '-'),
    subtitle: all && count != null ? t('home.merchantCount', { count, formatted: formatAmount(count) }) : t('home.openMerchantInfo'),
    open: () => openWebTabFromHome(!all && summary?.merchantId ? WEB_PATHS.merchantInfoDetail(summary.merchantId) : WEB_PATHS.merchantInfo),
  };
}
