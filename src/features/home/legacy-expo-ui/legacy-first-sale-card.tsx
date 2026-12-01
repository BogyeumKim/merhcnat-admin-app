import { Column, Row } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeButton } from '@/shared/ui/native-button';
import { NativeText } from '@/shared/ui/native-text';

import { HomeCard, IconBadge } from './legacy-home-card';

/**
 * 아직 받은 결제가 없는 가맹점의 빈 상태(Stripe·Square 대시보드의 "첫 결제 받기"): 빈 막대·0원 카드만 남기지 않고
 * 다음 행동 하나(결제 요청)를 준다. 보일지는 수치로만 정한다(`awaitsFirstSale`). 버튼은 홈에서 유일한 채움(주) 버튼이다.
 */
export function FirstSaleCard({ onRequestPayment }: { onRequestPayment: () => void }) {
  const { t } = useTranslation();

  return (
    <HomeCard gap={spacing.md}>
      <Row alignment="start" spacing={spacing.sm + spacing.xs} style={{ width: '100%' }}>
        <IconBadge icon={icons.paymentRequest} />
        <Column spacing={spacing.xs} modifiers={FILL_ROW}>
          <NativeText variant="headline">{t('home.firstSaleTitle')}</NativeText>
          <NativeText variant="subhead" tone="secondary">
            {t('home.firstSaleBody')}
          </NativeText>
        </Column>
      </Row>
      <NativeButton testID="home-first-sale" label={t('home.firstSaleAction')} onPress={onRequestPayment} />
    </HomeCard>
  );
}
