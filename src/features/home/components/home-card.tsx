import type { PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';
import { icons } from '@/shared/ui/icons';

/**
 * 카드 모양 단계(디자인 시안 `Home.dc`): 맨 위 대표 카드는 한 단계 크게(28), 일반 카드·타일은 웹 탭 카드와 같은 24, 얇은 한 행은 20.
 * 그림자·테두리 없이 canvas와 카드 바탕색 차이로만 나눈다(웹 `Card`와 같음).
 */
/** 모든 카드의 안쪽 좌우 여백(20). 카드마다 같아야 글자가 한 세로줄에 맞는다(상단 이름표·약관 줄도 이 줄에 맞춘다). */
export const CARD_INSET = spacing.md + spacing.xs;
/** 행·링크의 위아래 여백: 한 줄 글자와 합쳐 44 터치 높이. */
export const ROW_PADDING = spacing.sm + spacing.xs;

const SHAPES = {
  // 맨 아래 줄(기준 시각 버튼)이 위아래 12를 이미 가져 아래 여백을 그만큼 줄인다(보이는 여백은 위와 같은 24).
  hero: { borderRadius: radius.hero, paddingTop: spacing.lg, paddingBottom: spacing.sm + spacing.xs, paddingHorizontal: CARD_INSET },
  section: { borderRadius: radius.xl, paddingVertical: CARD_INSET, paddingHorizontal: CARD_INSET },
  // 행 목록 카드: 행·제목 링크가 위아래 12씩 가져 카드 위아래 여백을 8로 줄인다(보이는 여백 20).
  list: { borderRadius: radius.xl, paddingVertical: spacing.sm, paddingHorizontal: CARD_INSET },
  tile: { borderRadius: radius.xl, paddingVertical: spacing.md, paddingHorizontal: CARD_INSET },
  row: { borderRadius: radius.card, paddingVertical: spacing.sm + spacing.xs, paddingHorizontal: CARD_INSET },
} as const;

export type HomeCardShape = keyof typeof SHAPES;

type HomeCardProps = PropsWithChildren<{
  shape?: HomeCardShape;
  /** 카드 전체를 누르는 경우(타일, 선지급 배너). 안에 다른 버튼을 두지 않는다(스크린 리더가 한 요소로 합친다). */
  onPress?: () => void;
  /** 내용 사이 간격. 기본 `sm`. */
  gap?: number;
  /** 누르는 카드의 스크린 리더 이름. 누르는 카드에는 반드시 준다. */
  label?: string;
  testID?: string;
  /** 바깥 배치(나란한 타일의 flex 등). */
  style?: StyleProp<ViewStyle>;
}>;

/** 홈 블록 하나 = canvas 위 카드 하나. 폭은 부모를 채운다. 나란한 짝의 높이는 부모 행의 기본 `alignItems: 'stretch'`가 맞춘다. */
export function HomeCard({ shape = 'section', onPress, gap = spacing.sm, label, testID, style, children }: HomeCardProps) {
  const colors = useNativeColors();
  const surface = [{ ...SHAPES[shape], gap, borderCurve: 'continuous', backgroundColor: colors.card } as const, style];

  if (onPress) {
    return (
      <AppPressable onPress={onPress} label={label ?? ''} testID={testID} highlight style={[surface, { overflow: 'hidden' }]}>
        {children}
      </AppPressable>
    );
  }
  return (
    <View testID={testID} style={surface}>
      {children}
    </View>
  );
}

/**
 * 카드 제목 줄: 왼쪽 굵은 제목(17), 오른쪽에 조용한 링크("자세히 >") 또는 짧은 보조 값("하루 평균 …").
 * 한 줄에 다 들어가지 않으면(작은 칸, 큰 글꼴) 오른쪽 요소가 제목 아래 줄로 내려간다(`flexWrap`).
 * 줄바꿈 행의 글은 `flexGrow`만 준다: `flexGrow`+`flexShrink`를 함께 가진 자식이 하나뿐이면 Yoga가 flex-basis를 0으로 두어
 * 줄바꿈이 일어나지 않는다(`computeFlexBasisForChildren`의 single flex child 최적화, 큰 글꼴에서 글자가 한 자씩 세로로 늘어섰다).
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

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm }}>
      <AppText variant="headline" style={{ flexGrow: 1 }}>
        {title}
      </AppText>
      {trailing ? (
        <AppText variant="caption" tone="secondary" tabular>
          {trailing}
        </AppText>
      ) : null}
      {link && onLink ? (
        <AppPressable
          testID={testID}
          label={link}
          onPress={onLink}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, paddingVertical: ROW_PADDING }}>
          {/* 큰 글꼴·좁은 칸에서 링크 글이 아이콘을 밀어내지 않고 줄바꿈되게(줄바꿈 행이 아닌 [글 | 아이콘] 줄). */}
          <AppText variant="subhead" tone="secondary" style={{ flexShrink: 1 }}>
            {link}
          </AppText>
          <AppIcon name={icons.chevronRight} size={14} color={colors.secondaryText} />
        </AppPressable>
      ) : null}
    </View>
  );
}

/** 배지 36 = 글리프 20 + 사방 8. */
const BADGE_ICON = 20;

/** 콘텐츠 아이콘의 범주 색(`colors.ts` `category*`). `neutral`은 도구·이동 아이콘(`tonal` 위 `secondaryText`). */
export type Category = 'violet' | 'indigo' | 'teal' | 'amber' | 'green' | 'neutral';
/** 배지 색조: 범주 또는 바로 봐야 하는 일(`danger`). */
export type IconTone = 'danger' | Category;

type Palette = ReturnType<typeof useNativeColors>;

/** 색조 → [글리프, 바탕] 토큰. 범주 색은 아이콘 전용이다(링크·선택 상태·본문 글자에 쓰지 않는다). */
const TONE_COLORS = {
  danger: ['danger', 'dangerSurface'],
  violet: ['categoryViolet', 'categoryVioletSurface'],
  indigo: ['categoryIndigo', 'categoryIndigoSurface'],
  teal: ['categoryTeal', 'categoryTealSurface'],
  amber: ['categoryAmber', 'categoryAmberSurface'],
  green: ['categoryGreen', 'categoryGreenSurface'],
  neutral: ['secondaryText', 'tonal'],
} as const satisfies Record<IconTone, readonly [keyof Palette, keyof Palette]>;

/** 색조의 글리프·바탕 색(배지, 바로가기 타일이 함께 쓴다). */
export function useToneColors(tone: IconTone) {
  const colors = useNativeColors();
  const [glyph, surface] = TONE_COLORS[tone];
  return { glyph: colors[glyph], surface: colors[surface] };
}

/**
 * 행 앞의 둥근 아이콘 배지(확인할 일 행, 선지급 배너, 첫 결제 안내, 부가세). 같은 크기라 여러 카드의 배지가 한 세로줄에 맞는다.
 * 바탕은 색조의 옅은 면, 글리프는 색조 색(토스 홈처럼 범주마다 색). 빨강 글리프는 `danger`에만 쓴다.
 */
export function IconBadge({ icon, tone = 'neutral' }: { icon: DecorativeIconProps['name']; tone?: IconTone }) {
  const { glyph, surface } = useToneColors(tone);

  return (
    <View style={{ padding: spacing.sm, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: surface }}>
      <AppIcon name={icon} size={BADGE_ICON} color={glyph} />
    </View>
  );
}

/**
 * 카드 안 빈 상태 한 줄: 중립 아이콘(18) + 보조색 문구. 문구가 기간을 밝혀("최근 7일", "오늘") 무엇이 비었는지 글로 전한다.
 * 행동 버튼은 두지 않는다(토스·Stripe 위젯 빈 상태). 아이콘은 장식이라 스크린 리더는 문구만 읽는다.
 */
export function EmptyLine({ icon, text, testID, style }: { icon: DecorativeIconProps['name']; text: string; testID?: string; style?: StyleProp<ViewStyle> }) {
  const colors = useNativeColors();

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, style]}>
      <AppIcon name={icon} size={18} color={colors.secondaryText} />
      <AppText testID={testID} variant="subhead" tone="secondary" style={{ flexShrink: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

/** 카드 안 행 구분선(1). 장식이라 `separator` 색. */
export function RowDivider() {
  const colors = useNativeColors();
  return <View style={{ height: 1, backgroundColor: colors.separator }} />;
}
