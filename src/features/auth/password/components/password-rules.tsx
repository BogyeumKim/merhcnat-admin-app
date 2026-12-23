import { Column, Row } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { spacing, useInlineIconSize, useNativeColors } from '@/shared/theme';
import { DecorativeIcon } from '@/shared/ui/decorative-icon';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';

import type { PasswordRules, RuleState } from '../model/password-rules';

/** 규칙 표시 아이콘의 기본 크기: 본문(subhead) 한 줄 높이. 글자와 함께 커진다. */
const MARK_SIZE = 18;
const MARK = { ok: icons.ruleOk, wait: icons.ruleWait, fail: icons.ruleFail } as const satisfies Record<RuleState, unknown>;
/** 충족은 초록, 대기는 회색. 빨강은 서버가 거부한 줄뿐이다(입력 중에는 혼내지 않음, 디자인 1-9). */
const TONE = { ok: 'success', wait: 'secondary', fail: 'danger' } as const satisfies Record<RuleState, string>;

function Rule({ state, text }: { state: RuleState; text: string }) {
  const colors = useNativeColors();
  const iconSize = useInlineIconSize(MARK_SIZE);
  const color = { ok: colors.success, wait: colors.secondaryText, fail: colors.danger }[state];

  return (
    <Row alignment="center" spacing={spacing.sm}>
      <DecorativeIcon name={MARK[state]} size={iconSize} color={color} />
      {/* 글이 남는 폭에서 줄바꿈된다(큰 글꼴). */}
      <Column modifiers={FILL_ROW}>
        <NativeText variant="subhead" tone={TONE[state]}>
          {text}
        </NativeText>
      </Column>
    </Row>
  );
}

/** 새 비밀번호 입력란 아래의 규칙 목록. 처음엔 회색 빈 원, 충족하면 초록 체크 원, 서버가 거부한 줄만 빨간 X 원(색만이 아니라 모양도 다르다). 아이디를 몰라 판단할 수 없는 "아이디 포함" 줄은 숨긴다. */
export function PasswordRulesList({ rules }: { rules: PasswordRules }) {
  const { t } = useTranslation();

  return (
    <Column spacing={spacing.sm - spacing.xxs} style={{ width: '100%' }}>
      <Rule state={rules.length} text={t('auth.passwordChange.ruleLength')} />
      <Rule
        state={rules.charset}
        text={rules.invalidChars ? t('auth.passwordChange.ruleCharsetInvalid') : t('auth.passwordChange.ruleCharset')}
      />
      {rules.userId ? <Rule state={rules.userId} text={t('auth.passwordChange.ruleUserId')} /> : null}
      <Rule state={rules.reuse} text={t('auth.passwordChange.ruleReuse')} />
    </Column>
  );
}
