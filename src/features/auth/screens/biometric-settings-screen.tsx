import { Column } from '@expo/ui';
import { Stack } from 'expo-router';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { InfoRows } from '@/shared/ui/info-rows';
import { NativeText } from '@/shared/ui/native-text';
import { TabScreen } from '@/shared/ui/tab-screen';

import { useBiometricSettings } from '../hooks/use-biometric-settings';

/**
 * 설정 > 생체 인증 로그인(`/settings/biometric`, iOS 설정의 Face ID 하위 화면 패턴): 켜기/끄기 토글, 상태 또는 켤 수 없는 이유, 짧은 설명.
 * 스위치는 설정 화면과 같은 둥근 묶음 행(`InfoRows variant="settings"`의 `toggle` 행), 상태·설명은 묶음 아래 보조 문구.
 * 모든 계정에서 같은 모양이다(대상이 아니거나 기기에서 쓸 수 없으면 토글을 끄고 이유를 보여 준다). 동작은 `useBiometricSettings`에 있다.
 */
export default function BiometricSettingsScreen() {
  const { t } = useTranslation();
  const biometric = useBiometricSettings();

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('settings.biometricLogin') }} />
      <TabScreen canvas>
        <Column spacing={spacing.sm} style={{ width: '100%' }}>
          <InfoRows
            variant="settings"
            rows={[
              {
                label: t('settings.biometricLogin'),
                toggle: { value: biometric.enabled, disabled: biometric.disabled, onValueChange: biometric.toggle },
                testID: 'settings-biometric-toggle',
              },
            ]}
          />
          {biometric.message ? (
            <NativeText variant="subhead">
              {biometric.message}
            </NativeText>
          ) : null}
          <NativeText variant="subhead" tone="secondary">
            {t('settings.biometricHint')}
          </NativeText>
        </Column>
      </TabScreen>
    </>
  );
}
