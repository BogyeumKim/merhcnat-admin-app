import { Column, Icon, Row } from '@expo/ui';

import { useCapabilities } from '@/features/auth';
import { openMenuItem, visibleItemIds } from '@/features/menu';
import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';

import { HomeCard } from './home-card';

/** 배지 36 = 글리프 20 + 위아래 8(`FailedRow`와 같은 크기라 두 행이 한 세로줄에 맞는다). */
const BADGE_ICON = 20;

/**
 * 선지급 안내 행: 중립 배지(지폐) + 혜택 제목 + 한 줄 설명 + 쉐브론. 카드 전체가 한 버튼이고 누르면 선지급 신청 화면.
 * 혜택을 먼저 말하되 수수료·금액 같은 숫자는 약속하지 않는다(서버가 주는 값이 없다). 바로 위 결제 실패 행과 헷갈리지 않게
 * 배지는 오류·브랜드 색이 아닌 `tonal` 바탕에 행동색 글리프만 쓴다.
 * 서버의 가맹점별 플래그(`prepayAvailable`)와 계정 유형이 모두 허용할 때만 보인다.
 */
export function PrepayBanner({ available }: { available: boolean }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const allowedByType = visibleItemIds(useCapabilities()).includes('prepay');
  if (!available || !allowedByType) return null;

  return (
    <HomeCard
      shape="row"
      onPress={() => openMenuItem('prepay')}
      label={`${t('home.prepayTitle')}, ${t('home.prepayBody')}`}
      testID="home-prepay">
      <Row alignment="center" spacing={spacing.sm + spacing.xs} style={{ width: '100%' }}>
        <Column style={{ padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.tonal }}>
          <Icon name={icons.advancePayout} size={BADGE_ICON} color={colors.actionText} />
        </Column>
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
