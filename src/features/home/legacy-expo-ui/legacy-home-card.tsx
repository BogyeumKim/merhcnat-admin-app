import { Column, Icon, Row } from '@expo/ui';
import type { ComponentProps, PropsWithChildren } from 'react';

import { radius, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import type { EqualHeightSlot } from '@/shared/ui/equal-heights.types';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

/**
 * 카드 모양 단계(디자인 시안 `Home.dc`): 맨 위 대표 카드는 한 단계 크게(28), 일반 카드·타일은 웹 탭 카드와 같은 24, 얇은 한 행은 20.
 * 그림자·테두리 없이 canvas와 카드 바탕색 차이로만 나눈다(웹 `Card`와 같음).
 */
/** 모든 카드의 안쪽 좌우 여백(20). 카드마다 같아야 글자가 한 세로줄에 맞는다(상단 이름표·약관 줄도 이 줄에 맞춘다). */
export const CARD_INSET = spacing.md + spacing.xs;

const SHAPES = {
  // 맨 아래 줄(기준 시각 버튼)이 44 터치 높이를 위해 위아래 12를 이미 가져 아래 여백을 그만큼 줄인다(보이는 여백은 위와 같은 24).
  hero: { borderRadius: radius.hero, paddingTop: spacing.lg, paddingBottom: spacing.sm + spacing.xs, paddingHorizontal: CARD_INSET },
  section: { borderRadius: radius.xl, paddingVertical: CARD_INSET, paddingHorizontal: CARD_INSET },
  // 행 목록 카드: 행·제목 링크가 위아래 12씩 터치 여백을 가져 카드 위아래 여백을 8로 줄인다(보이는 여백 20, `section`과 같음).
  list: { borderRadius: radius.xl, paddingVertical: spacing.sm, paddingHorizontal: CARD_INSET },
  tile: { borderRadius: radius.xl, paddingVertical: spacing.md, paddingHorizontal: CARD_INSET },
  row: { borderRadius: radius.card, paddingVertical: spacing.sm + spacing.xs, paddingHorizontal: CARD_INSET },
} as const;

const FULL_WIDTH = { width: '100%' } as const;

export type HomeCardShape = keyof typeof SHAPES;

type HomeCardProps = PropsWithChildren<{
  shape?: HomeCardShape;
  /** 카드 전체를 누르는 경우(타일, 결제 실패 행). 안에 다른 버튼을 두지 않는다(VoiceOver가 한 요소로 합친다). */
  onPress?: () => void;
  /** 내용 사이 간격. 기본 `sm`. */
  gap?: number;
  /** 누르는 카드의 스크린 리더 이름. iOS는 없으면 `testID`를 이름으로 읽었다(Duo 실측), 누르는 카드에는 반드시 준다. */
  label?: string;
  testID?: string;
  /** 나란한 짝 카드(타일)의 높이 맞춤. `useEqualHeights().slot(i)` 값을 그대로 넘긴다. */
  equalHeight?: EqualHeightSlot;
}>;

/**
 * 홈 블록 하나 = canvas 위 흰 카드 하나. 폭은 부모를 채운다(타일은 부모 칸이 폭을 나눈다).
 * 면(패딩·배경)과 내용(간격)을 두 겹으로 둔다: 짝 카드 높이 맞춤(`equalHeight`)은 면이 늘어나고 내용은 위쪽에 남는다.
 */
export function HomeCard({ shape = 'section', onPress, gap = spacing.sm, label, testID, equalHeight, children }: HomeCardProps) {
  const colors = useNativeColors();
  const press = onPress ? pressableA11y(label) : undefined;

  return (
    <Column
      testID={testID}
      onPress={onPress}
      modifiers={[...(press ?? []), ...(equalHeight?.surface ?? [])]}
      style={{ width: '100%', ...equalHeight?.surfaceStyle, ...SHAPES[shape], backgroundColor: colors.card }}>
      <Column spacing={gap} modifiers={equalHeight?.content} style={FULL_WIDTH}>
        {children}
      </Column>
    </Column>
  );
}

/**
 * 카드 제목 줄: 왼쪽 굵은 제목(17), 오른쪽에 조용한 링크("거래에서 보기 >") 또는 짧은 보조 값("하루 평균 …").
 * 링크는 회색 글자 + 작은 쉐브론이고 위아래 여백으로 44 터치 높이를 맞춘다(웹 `CardTitle` action과 같은 모양).
 */
export function CardTitle({
  title,
  link,
  onLink,
  trailing,
  testID,
}: {
  title: string;
  link?: string;
  onLink?: () => void;
  /** 링크 대신 오른쪽에 두는 보조 글자. */
  trailing?: string;
  testID?: string;
}) {
  const colors = useNativeColors();
  // 손쉬운 사용 글꼴에서는 보조 글자·링크를 제목 아래 줄로 내린다(나란히 두면 금액이 한 글자씩 꺾였다).
  // 나란히 둘 때도 제목 칸만 남는 폭을 받는다(`FILL_ROW`): 오른쪽 금액·링크가 자기 폭을 먼저 받아 숫자 중간에서 꺾이지 않고,
  // 좁으면 제목이 줄바꿈된다(Android 글꼴을 앱이 켜진 채 바꿔 배율이 아직 갱신되기 전에도 "하루 평균 2,510,000원"이 꺾이지 않음).
  const { isLargeText } = useWindowLayout();
  const Line = isLargeText ? Column : Row;

  return (
    <Line alignment={isLargeText ? 'start' : 'center'} spacing={isLargeText ? spacing.xxs : spacing.sm} style={{ width: '100%' }}>
      <Column modifiers={isLargeText ? undefined : FILL_ROW}>
        <NativeText variant="headline">{title}</NativeText>
      </Column>
      {trailing ? (
        <NativeText variant="caption" tone="secondary" tabular>
          {trailing}
        </NativeText>
      ) : null}
      {link && onLink ? (
        <Row
          testID={testID}
          alignment="center"
          spacing={spacing.xxs}
          onPress={onLink}
          modifiers={pressableA11y(link)}
          style={{ paddingVertical: spacing.sm + spacing.xs, paddingLeft: isLargeText ? 0 : spacing.sm }}>
          <NativeText variant="subhead" tone="secondary">
            {link}
          </NativeText>
          <Icon name={icons.chevronRight} size={14} color={colors.secondaryText} />
        </Row>
      ) : null}
    </Line>
  );
}

/** 배지 36 = 글리프 20 + 사방 8. 고정 크기 Column 안의 Icon은 Android에서 가운데 오지 않아 패딩으로 만든다(`.claude/rules/expo-ui.md`). */
const BADGE_ICON = 20;

/**
 * 행 앞의 둥근 아이콘 배지(확인할 일 행, 선지급 배너). 같은 크기라 여러 카드의 배지가 한 세로줄에 맞는다.
 * `danger`: 바로 봐야 하는 일(옅은 오류색 바탕 + 오류색 글리프). `neutral`: `tonal` 바탕 + 행동색 글리프.
 */
export function IconBadge({ icon, tone = 'neutral' }: { icon: ComponentProps<typeof Icon>['name']; tone?: 'danger' | 'neutral' }) {
  const colors = useNativeColors();
  const danger = tone === 'danger';

  return (
    <Column style={{ padding: spacing.sm, borderRadius: radius.md, backgroundColor: danger ? colors.dangerSurface : colors.tonal }}>
      <Icon name={icon} size={BADGE_ICON} color={danger ? colors.danger : colors.actionText} />
    </Column>
  );
}
