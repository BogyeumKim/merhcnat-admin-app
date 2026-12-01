import { Column, Icon, Row } from '@expo/ui';

import { openMenuItem } from '@/features/menu';
import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';

import { HomeCard, IconBadge } from './legacy-home-card';

/**
 * 선지급 안내 행: 중립 배지(지폐) + 혜택 제목 + 한 줄 설명 + 쉐브론. 카드 전체가 한 버튼이고 누르면 선지급 신청 화면.
 * 혜택을 먼저 말하되 수수료·금액 같은 숫자는 약속하지 않는다(서버가 주는 값이 없다). 결제 실패 행과 헷갈리지 않게
 * 배지는 오류·브랜드 색이 아닌 `tonal` 바탕에 행동색 글리프만 쓴다.
 * 모든 계정에 보인다(2026-11-30 사용자 결정). 가맹점별 사용 여부는 도착 화면이 SMS 결제 요청과 같은 방식으로 알린다.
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
      <Row alignment="center" spacing={spacing.sm + spacing.xs} style={{ width: '100%' }}>
        <IconBadge icon={icons.advancePayout} />
        <Column spacing={spacing.xxs} modifiers={FILL_ROW}>
          <NativeText variant="headline">{t('home.prepayTitle')}</NativeText>
          <NativeText variant="subhead" tone="secondary">
            {t('home.prepayBody')}
          </NativeText>
        </Column>
        <Icon name={icons.chevronRight} size={18} color={colors.secondaryText} />
      </Row>
    </HomeCard>
  );
}
