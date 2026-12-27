import { Column, Row } from '@expo/ui';

import { useSupportContact } from '@/shared/api/support-contact';
import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useInlineIconSize, useNativeColors } from '@/shared/theme';
import { DecorativeIcon } from '@/shared/ui/decorative-icon';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { IconButton } from '@/shared/ui/icon-button';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';
import { SheetFormScreen } from '@/shared/ui/sheet-form-screen';
import { StatusHeader } from '@/shared/ui/status-header';
import { SupportContactButtons } from '@/shared/ui/support-contact-buttons';

import { TOP_BAR_GLYPH } from '../../shared/components/top-bar';

/**
 * 인증 시트의 "인증할 연락처가 없어요" 단계(디자인 p8). 휴대폰·이메일 컬럼이 모두 비어 서버가
 * `MFA_REQUIRED` + 빈 `channels`를 내려준 경우다(별도 오류 status 없이 같은 200 `step: MFA_REQUIRED`로 온다).
 * 보안상 앱에서 연락처를 등록할 수 없어 고객센터 연락 버튼([카카오톡 상담] [전화 상담])을 하단에, 닫기 X를 제목 줄 끝에 둔다(2026-12-06).
 */
export function NoContactNotice({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const iconSize = useInlineIconSize(18);
  const contact = useSupportContact();

  return (
    <SheetFormScreen
      grabber
      footer={contact ? <SupportContactButtons contact={contact} /> : undefined}>
      {/* 닫기는 제목 줄 끝 X(도움말 시트와 같음): 하단은 고객센터 두 버튼만 남겨 다음 행동을 분명히 한다. */}
      <Row alignment="start" spacing={spacing.sm} style={{ width: '100%' }}>
        <Column modifiers={FILL_ROW}>
          <StatusHeader icon={icons.mail} tone="warning" title={t('auth.noContact.title')} body={t('auth.noContact.body')} />
        </Column>
        <IconButton
          icon={icons.close}
          size={TOP_BAR_GLYPH}
          color={colors.text}
          testID="no-contact-close"
          label={t('auth.noContact.close')}
          onPress={onClose}
        />
      </Row>
      <Row
        alignment="start"
        spacing={spacing.sm}
        style={{ width: '100%', padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.warningSurface }}>
        <DecorativeIcon name={icons.caution} size={iconSize} color={colors.warning} />
        <NativeText variant="subhead">{t('auth.noContact.note')}</NativeText>
      </Row>
    </SheetFormScreen>
  );
}
