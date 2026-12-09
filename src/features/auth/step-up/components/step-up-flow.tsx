import { useTranslation } from '@/shared/i18n';

import { CodeEntry } from '../../shared/components/code-entry';
import { MethodChoice } from '../../shared/components/method-choice';
import type { ChallengeOption } from '../../shared/model/schemas';
import { useStepUpFlow } from '../hooks/use-step-up-flow';

type StepUpFlowProps = {
  methods: ChallengeOption[];
  onVerified: () => void;
  onCancel: () => void;
  /** 확인 뒤 등록(생체 프롬프트)이 진행 중: 코드 칸을 잠그고 "확인하고 있어요"를 유지한다. */
  continuing: boolean;
  ownsSheetDetents?: boolean;
};

/**
 * 생체 등록 전 본인 확인(step-up) 화면. 로그인 인증번호 시트의 부품(`MethodChoice` → `CodeEntry`)을 그대로 쓰고,
 * 머리 문구로 "생체 인증을 켜려면 본인 확인이 필요해요"를 알린다. 새 시작(재시작 포함)마다 호출자가 `key`로 다시 마운트한다.
 */
export function StepUpFlow({ methods, onVerified, onCancel, continuing, ownsSheetDetents }: StepUpFlowProps) {
  const { t } = useTranslation();
  const flow = useStepUpFlow({ methods, onVerified, onCancel, ownsSheetDetents });
  const { sent } = flow;

  if (!sent) {
    return (
      <MethodChoice
        methods={methods}
        sendingMethod={flow.sendingMethod}
        errorMessage={flow.errorMessage}
        onChoose={flow.send}
        onCancel={flow.cancel}
        loginHelp={false}
        copy={{
          title: t('auth.stepUp.chooseMethodTitle'),
          emailOnlyTitle: t('auth.stepUp.emailOnlyTitle'),
          body: t('auth.stepUp.chooseMethodBody'),
        }}
      />
    );
  }
  return (
    <CodeEntry
      method={sent.method}
      destination={sent.destination}
      expired={flow.expired}
      pending={flow.verifying || continuing}
      serverError={flow.errorMessage}
      attempt={flow.attempt}
      onEdit={flow.clearError}
      onSubmit={flow.verify}
      expiresAt={sent.expiresAt}
      resend={{ availableAt: sent.resendAt, pending: flow.sending, onResend: flow.resend }}
      onBack={flow.backToMethod}
      onOtherMethod={methods.length > 1 ? flow.backToMethod : undefined}
      onSwitchToSms={methods.some((option) => option.method === 'SMS') ? () => flow.send('SMS') : undefined}
      onCancel={flow.cancel}
    />
  );
}
