import { Icon, Row } from '@expo/ui';

import { openWebTab, WEB_PATHS } from '@/features/web-tabs';
import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { Divider } from '@/shared/ui/divider';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';
import { SupportContactButtons } from '@/shared/ui/support-contact-buttons';

import { HomeCard } from './legacy-home-card';

/**
 * 고객센터 카드: 제목·운영 시간 + [카카오톡 상담][전화 상담](`SupportContactButtons`, 로그인 도움말 시트와 같은 버튼),
 * 아래에 "자주 묻는 질문 >" 한 줄(웹 전체메뉴 FAQ). 공지 전체는 상단 알림 버튼에서 연다.
 */
export function SupportCard() {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard shape="section" gap={spacing.md}>
      <SupportContactButtons header />
      <Divider color={colors.separator} />
      <Row
        testID="home-faq"
        alignment="center"
        onPress={() => openWebTab(WEB_PATHS.faq)}
        modifiers={pressableA11y(t('menu.items.faq.title'))}
        style={{ width: '100%', paddingVertical: spacing.xs }}>
        <Row modifiers={FILL_ROW}>
          <NativeText variant="body">{t('menu.items.faq.title')}</NativeText>
        </Row>
        <Icon name={icons.chevronRight} size={18} color={colors.secondaryText} />
      </Row>
    </HomeCard>
  );
}
