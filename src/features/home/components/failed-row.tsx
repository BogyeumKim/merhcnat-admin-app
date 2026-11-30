import { Column, Icon, Row } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';

import { HomeCard } from './home-card';

/** 배지 36 = 글리프 20 + 위아래 8. 고정 크기 Column 안의 Icon은 Android에서 가운데 오지 않아 패딩으로 만든다. */
const BADGE_ICON = 20;

/**
 * 오늘 결제 실패가 있을 때만 나오는 얇은 행(시안의 숫자 4): 옅은 오류색 사각 배지 + "오늘 결제 실패" + 건수 + 쉐브론.
 * 뜻은 색만이 아니라 문구로 전한다. 누르면 웹 거래 탭의 오늘 결제 실패 목록.
 */
export function FailedRow({ count, onPress }: { count: number; onPress: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard shape="row" onPress={onPress} label={`${t('home.failedToday')}, ${t('home.failedCount', { count })}`} testID="home-failed">
      <Row alignment="center" spacing={spacing.sm + spacing.xs} style={{ width: '100%' }}>
        <Column style={{ padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.dangerSurface }}>
          <Icon name={icons.paymentFailed} size={BADGE_ICON} color={colors.danger} />
        </Column>
        <Column modifiers={FILL_ROW}>
          <NativeText variant="body">{t('home.failedToday')}</NativeText>
        </Column>
        <NativeText variant="headline" tabular>
          {t('home.failedCount', { count })}
        </NativeText>
        <Icon name={icons.chevronRight} size={18} color={colors.secondaryText} />
      </Row>
    </HomeCard>
  );
}
