import { Column } from '@expo/ui';
import { Stack } from 'expo-router';

import { useBiometricSettingsRow, useConfirmSignOut } from '@/features/auth';
import { SUPPORTED_LANGUAGES, useTranslation, type Language } from '@/shared/i18n';
import { appVersionLabel } from '@/shared/lib/app-version';
import { spacing } from '@/shared/theme';
import { InfoRows } from '@/shared/ui/info-rows';
import { LIST_ROW_INSET } from '@/shared/ui/list-row-metrics';
import { NativeText } from '@/shared/ui/native-text';
import { TabScreen } from '@/shared/ui/tab-screen';

import { AccountCard } from '../components/account-card';
import { useSettingsScreen } from '../hooks/use-settings-screen';

/** 각 언어는 현재 UI 언어와 상관없이 해당 언어로 표시한다. */
const LANGUAGE_NAMES: Record<Language, string> = { ko: '한국어', en: 'English' };
const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((language) => ({ value: language, label: LANGUAGE_NAMES[language] }));

/**
 * 설정: 맨 위 계정 카드(`AccountCard`, 홈이 받은 상호·범위), 그 아래 2026-12-06 순서: 일반(언어·화면 모드 선택 메뉴, 앱 알림 한 행 = 현재 값 + 쉐브론 → 기기 설정), 계정·보안(비밀번호 변경, 생체 인증 로그인 → `/settings/biometric`),
 * 앱 정보(버전), 로그아웃(마지막 묶음). 토스·당근 설정처럼 자주 바꾸는 일반 항목이 위, 현재 값은 보조색 글자 + 쉐브론.
 * 모든 항목은 같은 설정 목록 행(`InfoRows variant="settings"`)이다: 행 전체가 눌리고 현재 값은 보조 텍스트(iOS 설정, Material 3 목록).
 * 목록 안에 버튼·입력란 모양을 섞지 않는다(2026-12-04). 페이지는 홈과 같은 canvas 바탕 위 카드 색 묶음(`TabScreen canvas`).
 * 행 앞에는 범주 색 배지, 묶음 제목은 카드 안 굵은 글자다(2026-12-23, 토스·SOL 설정).
 * 제목은 네이티브 헤더(`Stack.Screen`)가 그린다. 동작은 `useSettingsScreen`에 있다.
 */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const settings = useSettingsScreen();
  const biometric = useBiometricSettingsRow();
  const confirmSignOut = useConfirmSignOut();

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('menu.items.settings.title') }} />
      <TabScreen canvas>
        {/* 묶음 사이 12(`CANVAS_GAP`, 홈 카드와 같음). 제목은 카드 안(토스 설정), 설명은 카드 아래 8. */}
        <AccountCard />
        <Column spacing={spacing.sm} style={{ width: '100%' }}>
          <InfoRows
            variant="settings"
            title={t('settings.general')}
            rows={[
              {
                icon: 'language',
                label: t('settings.language'),
                value: LANGUAGE_NAMES[settings.language],
                menu: { options: LANGUAGE_OPTIONS, selected: settings.language, onSelect: settings.changeLanguage },
                testID: 'settings-language',
              },
              {
                icon: 'theme',
                label: t('settings.theme'),
                value: t(`settings.themeValue.${settings.theme}`),
                menu: { options: settings.themeOptions, selected: settings.theme, onSelect: settings.changeTheme },
                testID: 'settings-theme',
              },
              {
                icon: 'hideAmounts',
                label: t('settings.hideAmounts'),
                toggle: { value: settings.amountsHidden, onValueChange: settings.setAmountsHidden },
                testID: 'settings-hide-amounts',
              },
              ...(settings.notificationsOpen
                ? [
                    {
                      icon: 'notifications' as const,
                      label: t('settings.appNotifications'),
                      value: settings.pushLabel,
                      onPress: settings.openSystemSettings,
                      testID: 'settings-open-system',
                    },
                  ]
                : []),
            ]}
          />
          {settings.notificationsOpen ? (
            <Column style={{ width: '100%', paddingHorizontal: LIST_ROW_INSET, paddingBottom: spacing.xs }}>
              <NativeText variant="subhead" tone="secondary">
                {t('settings.pushHint')}
              </NativeText>
            </Column>
          ) : null}
        </Column>
        <InfoRows
          variant="settings"
          title={t('settings.accountSecurity')}
          rows={[
            {
              icon: 'password',
              label: t('settings.changePassword'),
              onPress: settings.openChangePassword,
              testID: 'settings-change-password',
            },
            {
              icon: 'biometric',
              label: t('settings.biometricLogin'),
              value: biometric.value,
              onPress: biometric.open,
              testID: 'settings-biometric-login',
            },
          ]}
        />
        <InfoRows
          variant="settings"
          title={t('settings.about')}
          rows={[{ icon: 'device', label: t('settings.version'), value: appVersionLabel() }]}
        />
        {/* 로그아웃은 마지막 묶음(2026-12-06 사용자 결정, 웹 전체메뉴 로그아웃도 유지). 같은 확인 대화상자(`useConfirmSignOut`). */}
        <InfoRows
          variant="settings"
          rows={[
            { icon: 'signOut', label: t('menu.signOut'), onPress: confirmSignOut, action: true, testID: 'settings-sign-out' },
          ]}
        />
      </TabScreen>
    </>
  );
}
