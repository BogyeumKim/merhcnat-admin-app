import { Column, Icon, Row } from '@expo/ui';

import { radius, spacing, useNativeColors } from '@/shared/theme';

import { Divider } from './divider';
import { FILL_ROW } from './fill-row';
import { FitRow } from './fit-row';
import { icons } from './icons';
import { NativeText } from './native-text';
import type { NativeTextTone } from './native-text.types';
import { pressableA11y } from './pressable-a11y';

/**
 * `tone`: 값 글자 색(강조가 필요한 값). 기본은 본문색.
 * `onPress`: 하위 화면으로 가는 탐색 행(iOS 설정 패턴: 오른쪽 값 + 쉐브론). 스크린 리더는 "라벨, 값, 버튼"으로 읽는다.
 */
type InfoRow = { label: string; value: string; tone?: NativeTextTone; onPress?: () => void; testID?: string };

const CHEVRON = 14;

/**
 * 상태 화면(점검 시간, 잠긴 계정)의 차분한 라벨/값 카드: 행은 헤어라인으로 나누고 값은 굵게.
 *  라벨은 왼쪽, 값은 오른쪽 끝. 한 줄에 들어가지 않으면(큰 글꼴, 긴 값) `FitRow`가 라벨 아래에 값을 쌓는다:
 *  나란히 두면 Android에서 라벨이 폭을 먼저 차지해 값이 몇 글자 폭으로 눌려 단어 중간에서 끊겼다(Pixel 글꼴 2.0 + 최대 화면 크기 실측).
 *  `onPress`가 있는 행은 끝에 쉐브론을 두고 행 전체를 누를 수 있다(쉐브론은 쌓여도 오른쪽 끝, 세로 가운데).
 */
export function InfoRows({ rows }: { rows: readonly InfoRow[] }) {
  const colors = useNativeColors();

  return (
    <Column style={{ width: '100%', paddingHorizontal: spacing.md, borderRadius: radius.lg, backgroundColor: colors.infoSurface }}>
      {rows.map((row, index) => (
        <Column key={row.label} style={{ width: '100%' }}>
          {index > 0 ? <Divider color={colors.hairline} /> : null}
          {row.onPress ? (
            <Row
              testID={row.testID}
              alignment="center"
              spacing={spacing.xs}
              onPress={row.onPress}
              modifiers={pressableA11y(row.label, row.value)}
              style={{ width: '100%', paddingVertical: spacing.md - spacing.xxs }}>
              <Column modifiers={FILL_ROW}>
                <LabelValue row={row} />
              </Column>
              <Icon name={icons.chevronRight} size={CHEVRON} color={colors.secondaryText} />
            </Row>
          ) : (
            <Column style={{ width: '100%', paddingVertical: spacing.md - spacing.xxs }}>
              <LabelValue row={row} />
            </Column>
          )}
        </Column>
      ))}
    </Column>
  );
}

/** 라벨(왼쪽)과 값(오른쪽 끝). 한 줄에 들어가지 않으면 라벨 아래에 값을 쌓는다. */
function LabelValue({ row }: { row: InfoRow }) {
  return (
    // spacing: 라벨과 값이 붙지 않게. 라벨이 남는 폭을 채워 값을 오른쪽 끝으로 민다(`FILL_ROW`).
    <FitRow spacing={spacing.xs} stackedSpacing={spacing.xxs}>
      <Column modifiers={FILL_ROW}>
        <NativeText variant="subhead" tone="secondary">
          {row.label}
        </NativeText>
      </Column>
      <NativeText variant="label" tone={row.tone}>
        {row.value}
      </NativeText>
    </FitRow>
  );
}
