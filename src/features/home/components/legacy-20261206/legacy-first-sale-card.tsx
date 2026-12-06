import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

import { HomeButton } from './legacy-home-button';
import { HomeCard, IconBadge } from './legacy-home-card';

/**
 * 아직 받은 결제가 없는 가맹점의 빈 상태(Stripe·Square 대시보드의 "첫 결제 받기"): 다음 행동 하나(결제 요청)를 준다.
 * 보일지는 수치로만 정한다(`awaitsFirstSale`). 버튼은 홈에서 유일한 채움(주) 버튼이다.
 */
export function FirstSaleCard({ onRequestPayment }: { onRequestPayment: () => void }) {
  const { t } = useTranslation();

  return (
    <HomeCard gap={spacing.md}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm + spacing.xs }}>
        <IconBadge icon={icons.paymentRequest} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="headline">{t('home.firstSaleTitle')}</AppText>
          <AppText variant="subhead" tone="secondary">
            {t('home.firstSaleBody')}
          </AppText>
        </View>
      </View>
      <HomeButton testID="home-first-sale" label={t('home.firstSaleAction')} onPress={onRequestPayment} />
    </HomeCard>
  );
}
