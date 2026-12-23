import { Column } from '@expo/ui';
import { ScrollView } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { ContentColumn } from '@/shared/ui/form-column';
import { icons } from '@/shared/ui/icons';
import { LinkText } from '@/shared/ui/link-text';
import { NativeButton } from '@/shared/ui/native-button';
import { NativeHost } from '@/shared/ui/native-host';
import { SheetGrabber } from '@/shared/ui/sheet-grabber';
import { SheetSurface } from '@/shared/ui/sheet-surface';
import { StatusHeader } from '@/shared/ui/status-header';

import { StepUpFlow } from '../../step-up/components/step-up-flow';
import { useBiometricOffer } from '../hooks/use-biometric-offer';

/** 변형별 문구 키. 재등록 안내는 [다시 보지 않기]가 없다(끄고 나면 다시 묻지 않으므로). */
const COPY = {
  offer: { title: 'auth.biometricLogin.offer.title', body: 'auth.biometricLogin.offer.body', register: 'auth.biometricLogin.offer.register' },
  reenroll: { title: 'auth.biometricLogin.reenroll.title', body: 'auth.biometricLogin.reenroll.body', register: 'auth.biometricLogin.reenroll.register' },
  foreignKey: { title: 'auth.biometricLogin.foreignKey.title', body: 'auth.biometricLogin.foreignKey.body', register: 'auth.biometricLogin.reenroll.register' },
} as const;

/** 좌우·아래 safe area는 시트 자신의 프레임 기준(`SheetFormScreen`의 좌우와 같음): 창 기준 인셋은 창 가운데 뜬 시트(펼친 Duo)를 한쪽으로 밀고 아래를 비웠다. */
const SHEET_EDGES: readonly Edge[] = ['left', 'right', 'bottom'];

/**
 * 로그인 직후 생체 인증 등록 제안(내용 높이 바텀 시트). [등록하기] · [나중에] · 작은 회색 링크 "다시 보지 않기".
 * 키 무효화 뒤에는 같은 시트의 재등록 안내 변형("생체 정보가 바뀌었어요", [다시 등록하기] · [나중에]).
 * 서버에 등록된 키가 이 기기 키가 아니면 다른 키 안내 변형("이 기기에서 등록하지 않은 생체 키가 있어요").
 * 서버가 본인 확인을 요구하면 같은 시트가 본인 확인 화면(`StepUpFlow`, 로그인 인증번호 시트 부품)으로 바뀐다.
 * 아래로 끌어 닫으면 [나중에]와 같다. 동작은 `useBiometricOffer`에 있다.
 */
export default function BiometricOfferScreen() {
  const { t } = useTranslation();
  const offer = useBiometricOffer();
  const copy = COPY[offer.kind];

  if (offer.stepUp && !offer.enrolled) {
    return (
      <StepUpFlow
        key={offer.stepUp.flowId}
        methods={offer.stepUp.methods}
        onVerified={offer.onStepUpVerified}
        onCancel={offer.later}
        continuing={offer.pending}
      />
    );
  }

  return (
    <SheetSurface dismissible>
      {/* 내용 높이 시트는 창보다 높아질 수 없다: 큰 글꼴에서 넘치면 스크롤해 버튼까지 닿게 한다(펼친 Duo + 가장 큰 글꼴에서 버튼이 화면 밖에 잘렸다). */}
      <SafeAreaView edges={SHEET_EDGES} style={{ flexShrink: 1 }}>
      <ScrollView bounces={false} style={{ flexGrow: 0 }}>
        <SheetGrabber />
        <NativeHost>
          {/* 넓은 시트(펼친 폴더블)에서도 폼 폭으로 가운데 둔다. */}
          <ContentColumn spacing={spacing.lg} paddingTop={spacing.lg} paddingBottom={spacing.md}>
            <StatusHeader
              // 등록이 끝나면 같은 자리에서 체크로 바뀐 뒤 시트가 닫힌다(`useBiometricOffer`).
              icon={icons.biometric}
              effect
              tone={offer.enrolled || offer.kind === 'offer' ? 'green' : 'warning'}
              mark={offer.enrolled ? 'done' : undefined}
              title={offer.enrolled ? t('auth.biometricLogin.offer.done') : t(copy.title)}
              body={t(copy.body)}
            />
            <Column spacing={spacing.sm} style={{ width: '100%' }}>
              <NativeButton
                testID="biometric-offer-register"
                label={t(copy.register)}
                loading={offer.pending}
                disabled={offer.enrolled}
                onPress={offer.register}
              />
              <NativeButton
                testID="biometric-offer-later"
                variant="tonal"
                label={t('auth.biometricLogin.offer.later')}
                disabled={offer.pending || offer.enrolled}
                onPress={offer.later}
              />
              {offer.kind === 'offer' ? (
                // 드문 선택이라 버튼 무게를 주지 않는다(작은 회색 밑줄 링크).
                <Column alignment="center" style={{ width: '100%' }}>
                  <LinkText testID="biometric-offer-never" onPress={() => { if (!offer.enrolled) offer.never(); }}>
                    {t('auth.biometricLogin.offer.never')}
                  </LinkText>
                </Column>
              ) : null}
            </Column>
          </ContentColumn>
        </NativeHost>
      </ScrollView>
      </SafeAreaView>
    </SheetSurface>
  );
}
