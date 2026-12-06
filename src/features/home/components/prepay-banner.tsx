import { View } from 'react-native';

import { openMenuItem } from '@/features/menu';
import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

import { HomeCard, IconBadge } from './home-card';

/**
 * 선지급 안내 행: indigo 배지(지폐) + 혜택 제목 + 한 줄 설명 + 쉐브론. 카드 전체가 한 버튼이고 누르면 선지급 신청 화면.
 * 수수료·금액 같은 숫자는 약속하지 않는다(서버가 주는 값이 없다). 모든 계정에 보인다(2026-11-30 사용자 결정).
 */
export function PrepayBanner() {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard
      shape="row"
      onPress={() => openMenuItem('prepay')}
      label={`${t('home.prepayTitle')}, ${t('home.prepayBody')}`}
      testID="home-prepay">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs }}>
        <IconBadge icon={icons.advancePayout} tone="indigo" />
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="headline">{t('home.prepayTitle')}</AppText>
          <AppText variant="subhead" tone="secondary">
            {t('home.prepayBody')}
          </AppText>
        </View>
        <AppIcon name={icons.chevronRight} size={18} color={colors.secondaryText} />
      </View>
    </HomeCard>
  );
}
