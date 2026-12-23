import { Column, Row } from '@expo/ui';
import { Stack } from 'expo-router';
import { Controller } from 'react-hook-form';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { IconBadgeHost } from '@/shared/ui/icon-badge';
import { icons } from '@/shared/ui/icons';
import { LabeledField } from '@/shared/ui/labeled-field';
import { NativeButton } from '@/shared/ui/native-button';
import { NativeText } from '@/shared/ui/native-text';
import { PlainFormScreen } from '@/shared/ui/plain-form-screen';
import { StatusHeader } from '@/shared/ui/status-header';

import { PASSWORD_MAX_LENGTH } from '../../shared/model/forms';
import { PasswordRulesList } from '../components/password-rules';
import { usePasswordChange, type PasswordChangeCopy } from '../hooks/use-password-change';
import type { PasswordChangeVariant } from '../mutations/use-change-password';

const TITLE_KEY = {
  temporary: 'auth.tempPassword.title',
  expired: 'auth.passwordChange.title',
  voluntary: 'auth.passwordChange.voluntaryTitle',
} as const satisfies Record<PasswordChangeCopy, string>;

const BODY_KEY = {
  temporary: 'auth.tempPassword.body',
  expired: 'auth.passwordChange.body',
  voluntary: 'auth.passwordChange.voluntaryBody',
} as const satisfies Record<PasswordChangeCopy, string>;

const HEADER_INSET = { top: spacing.lg, bottom: 0 };

/**
 * 비밀번호 변경 화면(두 흐름 공용): 임시비밀번호·90일 만료로 로그인 전(`temporary`, 문구는 서버 `reason`),
 * 설정에서 스스로 변경(`voluntary`). 로그인한 채 변경을 강제하는 흐름("나중에" 포함)은 없다.
 * 라우트가 아니라 `TempPasswordScreen`·`SettingsPasswordScreen`이 감싸서 쓴다.
 * 레이아웃은 Korpay 디자인(1-9)을 따르며, 현재 비밀번호 입력란만 서버가 요구해서 추가된 것이다.
 * 자동 포커스하지 않는다: 들어오자마자 키보드가 규칙 목록과 새 비밀번호 확인 칸을 가려 확인 칸이 없는 것처럼 보였다(2026-12-22 사용자 결정).
 * 요청 중에는 버튼에 스피너를 보이고 입력란을 잠근다.
 * 설정에서 스스로 바꾸는 흐름(`voluntary`)은 설정의 하위 화면이라 네이티브 헤더(제목 + 시스템 뒤로)를 쓰고, 상태 배지·[취소]가 없다(2026-12-06).
 * 로그인 전 강제 흐름은 헤더 없이 배지 + [로그인 화면으로] 그대로다.
 */
export default function PasswordChangeScreen({ variant }: { variant: PasswordChangeVariant }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const {
    control,
    copy,
    rules,
    matches,
    mismatch,
    currentError,
    newError,
    canSubmit,
    pending,
    submit,
    changeCurrent,
    changeNew,
    focusNew,
    focusConfirm,
    blurConfirm,
    leave,
  } = usePasswordChange(variant);

  const voluntary = variant === 'voluntary';
  const submitButton = (
    <NativeButton
      testID="password-change-submit"
      label={t('auth.passwordChange.submit')}
      disabled={!canSubmit}
      loading={pending}
      onPress={submit}
    />
  );

  return (
    <>
    {voluntary ? <Stack.Screen options={{ headerShown: true, title: t(TITLE_KEY[copy]), headerStyle: { backgroundColor: colors.background } }} /> : null}
    <PlainFormScreen
      wash={voluntary ? undefined : colors.categoryVioletSurface}
      // 넓은 창은 왼쪽 칸, 폰은 스크롤 첫 요소(위 여백 lg). 헤더가 있는 설정 흐름은 제목 없이 설명만.
      asideInset={HEADER_INSET}
      aside={
        voluntary ? (
          <Row alignment="center" spacing={spacing.sm + spacing.xs} style={{ width: '100%' }}>
            <IconBadgeHost icon="password" />
            <Column modifiers={FILL_ROW}>
              <NativeText tone="secondary">{t(BODY_KEY[copy])}</NativeText>
            </Column>
          </Row>
        ) : (
          <StatusHeader aboveForm icon={icons.password} tone="violet" title={t(TITLE_KEY[copy])} body={t(BODY_KEY[copy])} />
        )
      }
      footer={
        voluntary ? (
          submitButton
        ) : (
          <>
            {submitButton}
            <NativeButton testID="password-change-back" variant="text" label={t('auth.tempPassword.back')} disabled={pending} onPress={leave} />
          </>
        )
      }>
      <Controller
        control={control}
        name="currentPassword"
        render={({ field }) => (
          <LabeledField
            ref={field.ref}
            testID="password-change-current"
            label={copy === 'temporary' ? t('auth.tempPassword.current') : t('auth.passwordChange.current')}
            error={currentError}
            maxLength={PASSWORD_MAX_LENGTH}
            secureTextEntry
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!pending}
            returnKeyType="next"
            onChangeText={(text) => {
              changeCurrent();
              field.onChange(text);
            }}
            onBlur={field.onBlur}
            onSubmitEditing={focusNew}
          />
        )}
      />
      <Controller
        control={control}
        name="newPassword"
        render={({ field }) => (
          <Column spacing={spacing.sm} style={{ width: '100%' }}>
            <LabeledField
              ref={field.ref}
              testID="password-change-new"
              label={t('auth.passwordChange.new')}
              error={newError}
              maxLength={PASSWORD_MAX_LENGTH}
              secureTextEntry
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!pending}
              returnKeyType="next"
              onChangeText={(text) => {
                changeNew();
                field.onChange(text);
              }}
              onBlur={field.onBlur}
              onSubmitEditing={focusConfirm}
            />
            <PasswordRulesList rules={rules} />
          </Column>
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field }) => (
          <Column spacing={spacing.sm} style={{ width: '100%' }}>
            <LabeledField
              ref={field.ref}
              testID="password-change-confirm"
              label={t('auth.passwordChange.confirm')}
              maxLength={PASSWORD_MAX_LENGTH}
              secureTextEntry
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!pending}
              // 마지막 칸의 완료 키는 키보드만 내린다(로그인 폼과 같은 이유). 제출은 버튼으로만 한다.
              returnKeyType="done"
              onChangeText={field.onChange}
              onBlur={() => {
                field.onBlur();
                blurConfirm();
              }}
            />
            {matches || mismatch ? (
              <NativeText variant="caption" tone={matches ? 'success' : 'danger'}>
                {matches ? t('auth.passwordChange.match') : t('auth.passwordChange.mismatch')}
              </NativeText>
            ) : null}
          </Column>
        )}
      />
    </PlainFormScreen>
    </>
  );
}
