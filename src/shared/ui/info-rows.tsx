import { Column, Icon, Row } from '@expo/ui';

import { radius, spacing, useNativeColors } from '@/shared/theme';

import { Divider } from './divider';
import { FILL_ROW } from './fill-row';
import { FitRow } from './fit-row';
import { icons } from './icons';
import { LIST_ROW_GAP, LIST_ROW_PADDING } from './list-row-metrics';
import { MenuRow } from './menu-row';
import type { MenuRowOption } from './menu-row.types';
import { NativeSwitch } from './native-switch';
import { NativeText } from './native-text';
import type { NativeTextTone } from './native-text.types';
import { pressableA11y } from './pressable-a11y';

/**
 * `value`: 오른쪽 값(없으면 라벨만 있는 동작 행, 예: "비밀번호 변경").
 * `tone`: 값 글자 색(강조가 필요한 값). 기본은 본문색(`status`) 또는 보조색(`settings`).
 * `onPress`: 하위 화면·다른 앱으로 가는 탐색 행(오른쪽 값 + 쉐브론). 스크린 리더는 "라벨, 값, 버튼"으로 읽는다.
 * `menu`: 누르면 그 자리에 선택 메뉴가 열리는 행(설정 > 언어, `MenuRow`). 끝 표시는 위아래 chevron(iOS)·드롭다운 화살표(Android).
 * `toggle`: 라벨 + 스위치 행(`NativeSwitch`, 행 전체가 스위치). 값 글자는 쓰지 않는다(스위치가 상태).
 */
type InfoRow = {
  label: string;
  value?: string;
  tone?: NativeTextTone;
  onPress?: () => void;
  menu?: { options: readonly MenuRowOption[]; selected: string; onSelect: (value: string) => void };
  toggle?: { value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean };
  testID?: string;
};

/**
 * - `status`(기본): 상태 화면(점검 시간, 잠긴 계정)의 차분한 라벨/값 카드. 라벨은 보조색, 값은 굵게(읽을 값이 주인공).
 * - `settings`: 설정 목록(iOS 설정·Material 3 목록 행). 라벨이 주인공(본문색)이고 현재 값은 보조색 보조 텍스트.
 */
type InfoRowsVariant = 'status' | 'settings';

const CHEVRON = 14;
/** 스위치 행의 위아래 여백: 스위치 자체가 글자 줄보다 높아(Android 48dp 터치 영역, iOS 31pt) 글자 행보다 줄인다. */
const TOGGLE_PADDING = spacing.xs;

/**
 * 라벨/값 행을 둥근 그룹 하나에 헤어라인으로 나눠 담는다. 라벨은 왼쪽, 값은 오른쪽 끝.
 *  한 줄에 들어가지 않으면(큰 글꼴, 긴 값) `FitRow`가 라벨 아래에 값을 쌓는다:
 *  나란히 두면 Android에서 라벨이 폭을 먼저 차지해 값이 몇 글자 폭으로 눌려 단어 중간에서 끊겼다(Pixel 글꼴 2.0 + 최대 화면 크기 실측).
 *  `onPress`·`menu`가 있는 행은 행 전체를 누를 수 있고 끝 표시는 쌓여도 오른쪽 끝, 세로 가운데에 있다.
 *  설정 화면의 모든 항목(상태·동작·이동·선택)은 이 행 모양 하나로 그린다(버튼·입력란 모양을 섞지 않는다, 2026-12-04).
 */
export function InfoRows({ rows, variant = 'status' }: { rows: readonly InfoRow[]; variant?: InfoRowsVariant }) {
  const colors = useNativeColors();

  return (
    <Column style={{ width: '100%', paddingHorizontal: spacing.md, borderRadius: radius.lg, backgroundColor: colors.infoSurface }}>
      {rows.map((row, index) => (
        <Column key={row.label} style={{ width: '100%' }}>
          {index > 0 ? <Divider color={colors.hairline} /> : null}
          {row.toggle ? (
            <Column style={{ width: '100%', paddingVertical: TOGGLE_PADDING }}>
              <NativeSwitch
                testID={row.testID}
                label={row.label}
                value={row.toggle.value}
                disabled={row.toggle.disabled}
                onValueChange={row.toggle.onValueChange}
              />
            </Column>
          ) : row.menu ? (
            <MenuRow
              testID={row.testID}
              label={row.label}
              value={row.value ?? ''}
              options={row.menu.options}
              selected={row.menu.selected}
              onSelect={row.menu.onSelect}
              accessory={<Accessory icon={icons.menuDisclosure} />}>
              <Column modifiers={FILL_ROW}>
                <LabelValue row={row} variant={variant} />
              </Column>
            </MenuRow>
          ) : row.onPress ? (
            <Row
              testID={row.testID}
              alignment="center"
              spacing={LIST_ROW_GAP}
              onPress={row.onPress}
              modifiers={pressableA11y(row.label, row.value)}
              style={{ width: '100%', paddingVertical: LIST_ROW_PADDING }}>
              <RowContent row={row} variant={variant} accessory={icons.chevronRight} />
            </Row>
          ) : (
            <Column style={{ width: '100%', paddingVertical: LIST_ROW_PADDING }}>
              <LabelValue row={row} variant={variant} />
            </Column>
          )}
        </Column>
      ))}
    </Column>
  );
}

/** 누르는 행의 안쪽: 라벨/값(남는 폭) + 끝 표시 아이콘(장식, 이름은 행이 가진다). */
function RowContent({ row, variant, accessory }: { row: InfoRow; variant: InfoRowsVariant; accessory: typeof icons.chevronRight }) {
  return (
    <>
      <Column modifiers={FILL_ROW}>
        <LabelValue row={row} variant={variant} />
      </Column>
      <Accessory icon={accessory} />
    </>
  );
}

/** 행 끝 표시 아이콘(쉐브론·메뉴 표시, 장식). */
function Accessory({ icon }: { icon: typeof icons.chevronRight }) {
  const colors = useNativeColors();
  return <Icon name={icon} size={CHEVRON} color={colors.secondaryText} />;
}

/** 라벨(왼쪽)과 값(오른쪽 끝). 한 줄에 들어가지 않으면 라벨 아래에 값을 쌓는다. 값이 없으면 라벨만. */
function LabelValue({ row, variant }: { row: InfoRow; variant: InfoRowsVariant }) {
  const settings = variant === 'settings';

  return (
    // spacing: 라벨과 값이 붙지 않게. 라벨이 남는 폭을 채워 값을 오른쪽 끝으로 민다(`FILL_ROW`).
    <FitRow spacing={spacing.xs} stackedSpacing={spacing.xxs}>
      <Column modifiers={FILL_ROW}>
        <NativeText variant={settings ? 'body' : 'subhead'} tone={settings ? 'default' : 'secondary'}>
          {row.label}
        </NativeText>
      </Column>
      {row.value ? (
        <NativeText variant={settings ? 'body' : 'label'} tone={row.tone ?? (settings ? 'secondary' : 'default')}>
          {row.value}
        </NativeText>
      ) : null}
    </FitRow>
  );
}
