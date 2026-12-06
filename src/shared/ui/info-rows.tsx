import { Column, Icon } from '@expo/ui';

import { radius, spacing, useNativeColors } from '@/shared/theme';

import { Divider } from './divider';
import { FILL_ROW } from './fill-row';
import { FitRow } from './fit-row';
import { icons } from './icons';
import { DISCLOSURE_SIZE, LIST_ROW_INSET, LIST_ROW_PADDING } from './list-row-metrics';
import { MenuRow } from './menu-row';
import type { MenuRowOption } from './menu-row.types';
import { NativeSwitch } from './native-switch';
import { NativeText } from './native-text';
import type { NativeTextTone } from './native-text.types';
import { PressableRow } from './pressable-row';

/**
 * `value`: 오른쪽 값(없으면 라벨만 있는 동작 행, 예: "비밀번호 변경").
 * `tone`: 값 글자 색(강조가 필요한 값). 기본은 본문색(`status`) 또는 보조색(`settings`).
 * `onPress`: 하위 화면·다른 앱으로 가는 탐색 행(오른쪽 값 + 쉐브론). 스크린 리더는 "라벨, 값, 버튼"으로 읽는다.
 * `action`: 화면 이동 없이 그 자리에서 동작하는 행(로그아웃 → 확인 대화상자). 쉐브론이 없다(iOS HIG·M3: 쉐브론은 하위 화면 이동 표시).
 * `menu`: 누르면 그 자리에 선택 메뉴가 열리는 행(설정 > 언어, `MenuRow`). 끝 표시는 위아래 chevron(iOS)·드롭다운 화살표(Android).
 * `toggle`: 라벨 + 스위치 행(`NativeSwitch`, 행 전체가 스위치). 값 글자는 쓰지 않는다(스위치가 상태).
 */
type InfoRow = {
  label: string;
  value?: string;
  tone?: NativeTextTone;
  onPress?: () => void;
  action?: boolean;
  menu?: { options: readonly MenuRowOption[]; selected: string; onSelect: (value: string) => void };
  toggle?: { value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean };
  testID?: string;
};

/**
 * - `status`(기본): 상태 화면(점검 시간, 잠긴 계정)의 차분한 라벨/값 카드. 라벨은 보조색, 값은 굵게(읽을 값이 주인공).
 * - `settings`: 설정 목록(iOS 설정·Material 3 목록 행). 라벨이 주인공(본문색)이고 현재 값은 보조색 보조 텍스트.
 */
type InfoRowsVariant = 'status' | 'settings';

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
  // 설정 목록은 홈과 같이 canvas 페이지 위 카드 색 묶음(설정 화면이 `TabScreen canvas`), 상태 화면은 흰 페이지 위 옅은 패널 그대로.
  const surface = variant === 'settings' ? colors.card : colors.infoSurface;

  // 좌우 여백은 그룹이 아니라 행마다 둔다(`LIST_ROW_INSET`): 누름 표시가 행 전체 폭이고, 그룹의 둥근 모서리가 잘라 준다.
  return (
    <Column style={{ width: '100%', borderRadius: radius.lg, backgroundColor: surface }}>
      {rows.map((row, index) => (
        <Column key={row.label} style={{ width: '100%' }}>
          {index > 0 ? (
            <Column style={{ width: '100%', paddingHorizontal: LIST_ROW_INSET }}>
              <Divider color={colors.hairline} />
            </Column>
          ) : null}
          {row.toggle ? (
            <Column style={{ width: '100%', paddingVertical: TOGGLE_PADDING, paddingHorizontal: LIST_ROW_INSET }}>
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
            <PressableRow testID={row.testID} onPress={row.onPress} label={row.label} value={row.value}>
              <Column modifiers={FILL_ROW}>
                <LabelValue row={row} variant={variant} />
              </Column>
              {row.action ? null : <Accessory icon={icons.chevronRight} />}
            </PressableRow>
          ) : (
            <Column style={{ width: '100%', paddingVertical: LIST_ROW_PADDING, paddingHorizontal: LIST_ROW_INSET }}>
              <LabelValue row={row} variant={variant} />
            </Column>
          )}
        </Column>
      ))}
    </Column>
  );
}

/** 행 끝 표시 아이콘(쉐브론·메뉴 표시, 장식). */
function Accessory({ icon }: { icon: typeof icons.chevronRight }) {
  const colors = useNativeColors();
  return <Icon name={icon} size={DISCLOSURE_SIZE} color={colors.secondaryText} />;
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
