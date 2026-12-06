import { View } from 'react-native';

import { openWebTab, WEB_PATHS } from '@/features/web-tabs';
import { SUPPORT } from '@/shared/config/support';
import { useTranslation } from '@/shared/i18n';
import { openSupportChat, openSupportPhone } from '@/shared/lib/support-contact';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';
import { KAKAO_BROWN, KAKAO_YELLOW } from '@/shared/ui/support-contact-buttons';

import { HomeButton } from './legacy-home-button';
import { HomeCard, RowDivider } from './legacy-home-card';

/** 원 22 = 글리프 12 + 사방 5. */
const MARK_GLYPH = 12;
const MARK_PADDING = 5;
const PHONE_GLYPH = 20;

/** 카카오 마크(노란 원 + 말풍선, 브랜드 고정 색). */
function KakaoMark() {
  return (
    <View style={{ padding: MARK_PADDING, borderRadius: (MARK_GLYPH + MARK_PADDING * 2) / 2, backgroundColor: KAKAO_YELLOW }}>
      <AppIcon name={icons.kakaoTalk} size={MARK_GLYPH} color={KAKAO_BROWN} />
    </View>
  );
}

/**
 * 고객센터 카드: 제목·운영 시간 + [카카오톡][전화 상담](로그인 도움말 시트의 `SupportContactButtons`와 같은 라벨·동작),
 * 아래에 "자주 묻는 질문 >" 한 줄(웹 전체메뉴 FAQ). 두 버튼은 한 줄에 다 들어가지 않으면 위아래로 쌓인다(`flexWrap`).
 */
export function SupportCard() {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <HomeCard shape="section" gap={spacing.md}>
      <View style={{ gap: spacing.sm }}>
        <View style={{ gap: spacing.xxs }}>
          <AppText variant="headline">{t('support.title')}</AppText>
          <AppText variant="subhead" tone="secondary">
            {t('support.weekdayHours', SUPPORT.hours)}
          </AppText>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <HomeButton
            variant="tonal"
            label={t('support.kakao')}
            accessibilityLabel={t('support.kakaoA11y')}
            leading={<KakaoMark />}
            onPress={() => void openSupportChat()}
            testID="support-kakao"
            style={{ flexGrow: 1 }}
          />
          <HomeButton
            variant="tonal"
            label={t('support.phone')}
            accessibilityLabel={t('support.phoneA11y', { phone: SUPPORT.display })}
            leading={<AppIcon name={icons.phone} size={PHONE_GLYPH} color={colors.text} />}
            onPress={() => void openSupportPhone()}
            testID="support-phone"
            style={{ flexGrow: 1 }}
          />
        </View>
      </View>
      <RowDivider />
      <AppPressable
        testID="home-faq"
        label={t('menu.items.faq.title')}
        onPress={() => openWebTab(WEB_PATHS.faq)}
        highlight
        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.xs }}>
        <AppText variant="body" style={{ flex: 1 }}>
          {t('menu.items.faq.title')}
        </AppText>
        <AppIcon name={icons.chevronRight} size={18} color={colors.secondaryText} />
      </AppPressable>
    </HomeCard>
  );
}
