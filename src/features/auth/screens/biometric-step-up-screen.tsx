import { StepUpFlow } from '../components/step-up-flow';
import { useBiometricStepUpScreen } from '../hooks/use-biometric-step-up-screen';

/**
 * 설정 > 생체 인증 로그인을 켤 때 서버가 본인 확인을 요구하면 뜨는 시트(`/biometric-step-up`). 내용은 로그인 인증번호 시트의 부품을 그대로 쓰는
 * `StepUpFlow`이고, 동작은 `useBiometricStepUpScreen`에 있다.
 */
export default function BiometricStepUpScreen() {
  const screen = useBiometricStepUpScreen();
  const { flow } = screen;

  if (!flow) return null;
  return <StepUpFlow key={flow.flowId} methods={flow.methods} onVerified={screen.onVerified} onCancel={screen.cancel} continuing={screen.continuing} />;
}
