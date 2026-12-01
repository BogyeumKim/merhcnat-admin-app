import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { NativeButton } from '@/shared/ui/native-button';
import { NativeText } from '@/shared/ui/native-text';

import { HomeCard } from './legacy-home-card';

/** 수치를 불러오는 중이거나, 실패했는데 보여줄 캐시도 없을 때 대표 카드 자리에 놓는 카드(실패 시 다시 시도 버튼). */
export function SummaryStatus({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const { t } = useTranslation();

  return (
    <HomeCard shape="section" gap={spacing.md}>
      <NativeText variant={failed ? 'headline' : 'subhead'} tone="secondary">
        {failed ? t('home.loadFailed') : t('home.loading')}
      </NativeText>
      {failed ? <NativeButton testID="home-retry" variant="outlined" label={t('home.retry')} onPress={onRetry} /> : null}
    </HomeCard>
  );
}
