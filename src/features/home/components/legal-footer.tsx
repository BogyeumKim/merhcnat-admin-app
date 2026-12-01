import * as Application from 'expo-application';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CARD_INSET } from './home-card';

/** 홈 화면 맨 아래의 조용한 블록: 약관 링크와 앱 버전. */
export function LegalFooter() {
  const { t } = useTranslation();

  return (
    <View style={{ gap: spacing.xs, paddingHorizontal: CARD_INSET, paddingBottom: spacing.md }}>
      <AppText variant="caption" tone="secondary">
        {`${t('home.legalTerms')}  ·  ${t('home.legalPrivacy')}  ·  ${t('home.legalEft')}`}
      </AppText>
      <AppText variant="caption" tone="secondary">
        {t('home.version', { version: Application.nativeApplicationVersion ?? '' })}
      </AppText>
    </View>
  );
}
