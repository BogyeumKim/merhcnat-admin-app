import { Column } from '@expo/ui';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { ContentColumn } from '@/shared/ui/form-column';
import { icons } from '@/shared/ui/icons';
import { NativeButton } from '@/shared/ui/native-button';
import { NativeHost } from '@/shared/ui/native-host';
import { SheetGrabber } from '@/shared/ui/sheet-grabber';
import { SheetSurface } from '@/shared/ui/sheet-surface';
import { StatusHeader } from '@/shared/ui/status-header';

import { useBiometricOffer } from '../hooks/use-biometric-offer';

/**
 * 로그인 직후 생체 인증 등록 제안(내용 높이 바텀 시트). [등록하기] · [나중에] · [다시 보지 않기].
 * 아래로 끌어 닫으면 [나중에]와 같다. 동작은 `useBiometricOffer`에 있다.
 */
export default function BiometricOfferScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const offer = useBiometricOffer();

  return (
    <SheetSurface dismissible>
      <View style={{ paddingLeft: insets.left, paddingRight: insets.right }}>
        <SheetGrabber />
        <NativeHost>
          {/* 넓은 시트(펼친 폴더블)에서도 폼 폭으로 가운데 둔다. */}
          <ContentColumn spacing={spacing.lg} paddingTop={spacing.lg} paddingBottom={insets.bottom + spacing.md}>
            <StatusHeader
              icon={icons.shieldLock}
              tone="action"
              title={t('auth.biometricLogin.offer.title')}
              body={t('auth.biometricLogin.offer.body')}
            />
            <Column spacing={spacing.sm} style={{ width: '100%' }}>
              <NativeButton
                testID="biometric-offer-register"
                label={t('auth.biometricLogin.offer.register')}
                loading={offer.pending}
                onPress={offer.register}
              />
              <NativeButton
                testID="biometric-offer-later"
                variant="tonal"
                label={t('auth.biometricLogin.offer.later')}
                disabled={offer.pending}
                onPress={offer.later}
              />
              <NativeButton
                testID="biometric-offer-never"
                variant="text"
                label={t('auth.biometricLogin.offer.never')}
                disabled={offer.pending}
                onPress={offer.never}
              />
            </Column>
          </ContentColumn>
        </NativeHost>
      </View>
    </SheetSurface>
  );
}
