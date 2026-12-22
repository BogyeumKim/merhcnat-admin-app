import { Column, Row } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { DecorativeIcon } from '@/shared/ui/decorative-icon';
import { Divider } from '@/shared/ui/divider';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { IconTile } from '@/shared/ui/icon-tile';
import { icons } from '@/shared/ui/icons';
import { EXPAND_SIZE } from '@/shared/ui/list-row-metrics';
import { NativeText } from '@/shared/ui/native-text';
import { PressableBox } from '@/shared/ui/pressable-box';

import type { HelpItemId } from '../hooks/use-login-help';

const TILE = 32;
/** 누르는 영역이 줄 높이 전체(56)가 되게 여백을 안쪽에 둔다. */
const ROW_PADDING = spacing.sm + spacing.xs;

const ITEM_ICON = {
  id: { icon: icons.userId, tone: 'indigo' },
  pw: { icon: icons.password, tone: 'violet' },
  lock: { icon: icons.lock, tone: 'amber' },
  phone: { icon: icons.device, tone: 'teal' },
  otp: { icon: icons.totp, tone: 'violet' },
  signUp: { icon: icons.signUp, tone: 'green' },
} as const satisfies Record<HelpItemId, unknown>;

/**
 * 도움말 시트의 질문 하나: 위쪽 헤어라인 + 쉐브론이 있는 행이며, 열린 항목은 답변과 준비물을 보여준다.
 * 쉐브론은 열리면 위를 향한다(디자인 1-3 "화살표가 위로 돌아감").
 * 쉐브론은 장식(스크린 리더에서 숨김)이므로 펼침/접힘은 행의 접근성 값으로 알린다(`pressableA11y`의 `value`).
 * 제목은 `FILL_ROW`로 남는 폭만 받아 줄바꿈된다: 큰 글꼴에서 쉐브론이 0 폭으로 밀려 사라지지 않게(Android 360dp, 글꼴 2.0).
 */
export function HelpItem({ id, open, onToggle }: { id: HelpItemId; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const title = t(`auth.help.items.${id}.title`);
  const state = open ? t('common.a11y.expanded') : t('common.a11y.collapsed');

  return (
    <Column style={{ width: '100%' }}>
      <Divider color={colors.hairline} />
      <Column style={{ width: '100%', paddingBottom: open ? spacing.md : 0 }}>
        <PressableBox testID={`help-${id}`} onPress={onToggle} label={title} value={state} style={{ width: '100%', paddingVertical: ROW_PADDING }}>
          {/* 폭은 `FILL_ROW` 제목 열이 채운다(퍼센트는 iOS 버튼 라벨 안에서 풀리지 않음, `PressableBox`): 셰브런이 행 끝에 붙는다. */}
          <Row alignment="center" spacing={spacing.sm + spacing.xs}>
            <IconTile {...ITEM_ICON[id]} size={TILE} />
            <Column modifiers={FILL_ROW}>
              <NativeText variant="headline">{title}</NativeText>
            </Column>
            <DecorativeIcon name={open ? icons.chevronUp : icons.chevronDown} size={EXPAND_SIZE} color={colors.secondaryText} />
          </Row>
        </PressableBox>
        {open ? (
          // 답변은 제목 시작선에 맞춘다.
          <Column spacing={spacing.sm} style={{ width: '100%', paddingLeft: TILE + spacing.sm + spacing.xs }}>
            <NativeText tone="secondary">{t(`auth.help.items.${id}.body`)}</NativeText>
            <Row>
              <Column style={{ paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.tonal }}>
                <NativeText variant="caption">{t(`auth.help.items.${id}.prepare`)}</NativeText>
              </Column>
            </Row>
          </Column>
        ) : null}
      </Column>
    </Column>
  );
}
