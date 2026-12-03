import { Column } from '@expo/ui';
import * as Application from 'expo-application';
import { Stack } from 'expo-router';
import type { PropsWithChildren } from 'react';

import { useBiometricSettingsRow } from '@/features/auth';
import { SUPPORTED_LANGUAGES, useTranslation, type Language } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { InfoRows } from '@/shared/ui/info-rows';
import { NativeText } from '@/shared/ui/native-text';
import { TabScreen } from '@/shared/ui/tab-screen';

import { useSettingsScreen } from '../hooks/use-settings-screen';

/** 각 언어는 현재 UI 언어와 상관없이 해당 언어로 표시한다. */
const LANGUAGE_NAMES: Record<Language, string> = { ko: '한국어', en: 'English' };
const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((language) => ({ value: language, label: LANGUAGE_NAMES[language] }));

/**
 * 알림 권한(상태 + 기기 설정 열기 행), 계정(비밀번호 변경 행), 보안(생체 인증 로그인 탐색 행 → `/settings/biometric`, 모든 계정),
 * UI 언어(행을 누르면 네이티브 선택 메뉴), 앱 정보.
 * 모든 항목은 같은 설정 목록 행(`InfoRows variant="settings"`)이다: 행 전체가 눌리고 현재 값은 보조 텍스트(iOS 설정, Material 3 목록).
 * 목록 안에 버튼·입력란 모양을 섞지 않는다(2026-12-04: 큰 외곽선 알약 버튼·분홍 드롭다운이 다른 행과 달라 보였다).
 * 제목은 네이티브 헤더(`Stack.Screen`)가 그린다. 동작은 `useSettingsScreen`에 있다.
 */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const settings = useSettingsScreen();
  const biometric = useBiometricSettingsRow();

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('menu.items.settings.title') }} />
      <TabScreen>
        <Section title={t('settings.notifications')} footnote={t('settings.pushHint')}>
          <InfoRows
            variant="settings"
            rows={[
              { label: t('settings.pushStatus'), value: settings.pushLabel },
              { label: t('settings.openSystem'), onPress: settings.openSystemSettings, testID: 'settings-open-system' },
            ]}
          />
        </Section>
        <Section title={t('settings.account')}>
          <InfoRows
            variant="settings"
            rows={[{ label: t('settings.changePassword'), onPress: settings.openChangePassword, testID: 'settings-change-password' }]}
          />
        </Section>
        <Section title={t('settings.security')}>
          <InfoRows
            variant="settings"
            rows={[
              { label: t('settings.biometricLogin'), value: biometric.value, onPress: biometric.open, testID: 'settings-biometric-login' },
            ]}
          />
        </Section>
        <Section title={t('settings.general')}>
          <InfoRows
            variant="settings"
            rows={[
              {
                label: t('settings.language'),
                value: LANGUAGE_NAMES[settings.language],
                menu: { options: LANGUAGE_OPTIONS, selected: settings.language, onSelect: settings.changeLanguage },
                testID: 'settings-language',
              },
            ]}
          />
        </Section>
        <Section title={t('settings.about')}>
          <InfoRows variant="settings" rows={[{ label: t('settings.version'), value: Application.nativeApplicationVersion ?? '-' }]} />
        </Section>
      </TabScreen>
    </>
  );
}

/** 설정 그룹 하나: 머리글(보조색 라벨) + 행 그룹 + 선택적 설명(그룹 아래 보조 문구, iOS 설정 footer·M3 supporting text). */
function Section({ title, footnote, children }: PropsWithChildren<{ title: string; footnote?: string }>) {
  return (
    <Column spacing={spacing.sm} style={{ width: '100%' }}>
      <NativeText variant="label" tone="secondary">
        {title}
      </NativeText>
      {children}
      {footnote ? (
        <NativeText variant="subhead" tone="secondary">
          {footnote}
        </NativeText>
      ) : null}
    </Column>
  );
}
