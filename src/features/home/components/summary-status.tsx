import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

import { HomeButton } from './home-button';
import { HomeCard } from './home-card';

/**
 * 첫 불러오기가 실패했는데 보여줄 캐시도 없을 때 대표 카드 자리에 놓는 카드: 중립 오류 아이콘 + 한 줄 + [다시 시도](`secondary`).
 * 다시 시도는 주가 아닌 긍정 행동이라 옅은 빨강(`secondary`, 다크에서도 대비 7.5. 이전 outlined 라벨은 다크 3.40으로 AA 미달).
 * 로딩 중에는 이 카드 대신 카드 자리 스켈레톤(`HomeSkeletonCard`)을 그린다.
 */
export function SummaryStatus({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard shape="section" gap={spacing.md} testID="home-load-failed">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <AppIcon name={icons.error} size={20} color={colors.secondaryText} />
        <AppText variant="headline" style={{ flexShrink: 1 }}>
          {t('home.salesLoadFailed')}
        </AppText>
      </View>
      <HomeButton testID="home-retry" variant="secondary" label={t('home.retry')} onPress={onRetry} />
    </HomeCard>
  );
}
