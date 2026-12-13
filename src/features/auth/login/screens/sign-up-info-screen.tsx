import { Column, Row } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { closeSheet } from '@/shared/lib/open-sheet';
import { useNativeColors } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { IconButton } from '@/shared/ui/icon-button';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';
import { SheetFormScreen } from '@/shared/ui/sheet-form-screen';
import { SupportContactButtons } from '@/shared/ui/support-contact-buttons';

import { TOP_BAR_GLYPH } from '../../shared/components/top-bar';

/**
 * "회원가입을 하고 싶어요": 개인 가입은 없고 계약한 가맹점·대리점만 쓴다는 안내 + 고객센터 연락(도움말 시트와 같은 하단 버튼).
 * 모양·닫기(그래버 + X)는 "로그인이 안 되나요?" 시트와 같다.
 */
export default function SignUpInfoScreen() {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <SheetFormScreen grabber footer={<SupportContactButtons header />}>
      {/* 제목 줄에만 X를 둔다: 본문은 시트 폭을 다 쓴다(X 옆에 두면 큰 글꼴에서 본문이 반 폭으로 좁아졌다). */}
      <Row alignment="start" style={{ width: '100%' }}>
        <Column modifiers={FILL_ROW}>
          <NativeText variant="title">{t('auth.signUpInfo.title')}</NativeText>
        </Column>
        <IconButton icon={icons.close} size={TOP_BAR_GLYPH} weight="medium" color={colors.text} testID="sign-up-close" label={t('auth.verify.close')} onPress={closeSheet} />
      </Row>
      <NativeText>{t('auth.signUpInfo.body')}</NativeText>
    </SheetFormScreen>
  );
}
