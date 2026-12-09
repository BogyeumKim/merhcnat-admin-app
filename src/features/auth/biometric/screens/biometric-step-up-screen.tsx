import { useTranslation } from '@/shared/i18n';
import { useNativeColors } from '@/shared/theme';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';

import { StepUpFlow } from '../../step-up/components/step-up-flow';
import { useBiometricStepUpScreen } from '../hooks/use-biometric-step-up-screen';

/**
 * 설정 > 생체 인증 로그인을 켤 때 서버가 본인 확인을 요구하면 뜨는 시트(`/biometric-step-up`). 내용은 로그인 인증번호 시트의 부품을 그대로 쓰는
 * `StepUpFlow`이고, 동작은 `useBiometricStepUpScreen`에 있다.
 */
export default function BiometricStepUpScreen() {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const screen = useBiometricStepUpScreen();
  const { flow } = screen;

  // 흐름을 준비하는 동안 빈 시트 대신 스피너(0.3초 뒤).
  if (!flow) return <LoadingOverlay label={t('home.loading')} background={colors.sheet} />;
  return <StepUpFlow key={flow.flowId} methods={flow.methods} onVerified={screen.onVerified} onCancel={screen.cancel} continuing={screen.continuing} />;
}
