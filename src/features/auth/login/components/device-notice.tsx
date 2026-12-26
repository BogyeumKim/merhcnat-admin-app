import { useTranslation } from '@/shared/i18n';
import { icons } from '@/shared/ui/icons';
import { InfoRows } from '@/shared/ui/info-rows';
import { NativeButton } from '@/shared/ui/native-button';
import { SheetFormScreen } from '@/shared/ui/sheet-form-screen';
import { StatusHeader } from '@/shared/ui/status-header';

import { EmphasisText } from './emphasis-text';

type DeviceNoticeProps = {
  /** 이 기기가 다른 계정에 등록돼 있음(서버는 그 계정 아이디를 주지 않는다). 아니면 본인 아이디가 다른 기기에 등록돼 있는 경우다. */
  otherAccount?: boolean;
  /** 로그인 화면에서 방금 입력한 ID. 사용자가 직접 입력한 값이라 가리지 않고 그대로 보인다. */
  enteredUserId?: string;
  onContinue: () => void;
  onCancel: () => void;
};

/**
 * "기기 등록을 변경할까요?" (디자인 1-4): 아이콘 배지, 제목, 굵은 구간이 있는 설명, [변경하기] / [닫기].
 * 아이디 카드(현재 등록된 아이디 · 변경할 아이디)는 이 기기의 계정이 바뀔 때만 보인다: 본인이 새 기기로 옮길 때는 두 값이 같은 아이디다.
 * 시트 공통 규칙대로 그래버와 스와이프로도 닫히고, 닫으면 로그인 입력값은 남는다.
 */
export function DeviceNotice({ otherAccount, enteredUserId, onContinue, onCancel }: DeviceNoticeProps) {
  const { t } = useTranslation();
  const rows = [
    { label: t('auth.verify.deviceCurrentLabel'), value: t('auth.verify.deviceOtherAccount') },
    ...(enteredUserId ? [{ label: t('auth.verify.deviceNewLabel'), value: enteredUserId }] : []),
  ];

  return (
    <SheetFormScreen
      grabber
      footer={
        <>
          <NativeButton testID="device-continue" label={t('auth.verify.deviceChange')} onPress={onContinue} />
          <NativeButton testID="verify-cancel" variant="tonal" label={t('auth.verify.close')} onPress={onCancel} />
        </>
      }>
      <StatusHeader icon={icons.deviceTransfer} tone="warning" title={t('auth.verify.deviceChangedTitle')} />
      {otherAccount ? <InfoRows rows={rows} /> : null}
      <EmphasisText>{t(otherAccount ? 'auth.verify.deviceOtherAccountBody' : 'auth.verify.deviceMovedBody')}</EmphasisText>
    </SheetFormScreen>
  );
}
