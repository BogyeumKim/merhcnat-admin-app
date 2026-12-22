import type { PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';

/**
 * 카드 모양 단계: 일반 카드는 웹 탭 카드와 같은 24. 꽉 찬 색의 대표 카드는 `HeroSurface`(28).
 * 그림자·테두리 없이 canvas와 카드 바탕색 차이로만 나눈다(웹 `Card`와 같음).
 */
/** 모든 카드의 안쪽 좌우 여백(20). 카드마다 같아야 글자가 한 세로줄에 맞는다(상단 이름표·약관 줄도 이 줄에 맞춘다). */
export const CARD_INSET = spacing.md + spacing.xs;
/** 행·링크의 위아래 여백: 한 줄 글자와 합쳐 44 터치 높이. */
export const ROW_PADDING = spacing.sm + spacing.xs;

const SHAPES = {
  section: { borderRadius: radius.xl, paddingVertical: CARD_INSET, paddingHorizontal: CARD_INSET },
  // 행 목록 카드: 행·제목 링크가 위아래 12씩 가져 카드 위아래 여백을 8로 줄인다(보이는 여백 20).
  list: { borderRadius: radius.xl, paddingVertical: spacing.sm, paddingHorizontal: CARD_INSET },
} as const;

export type HomeCardShape = keyof typeof SHAPES;

type HomeCardProps = PropsWithChildren<{
  shape?: HomeCardShape;
  /** 내용 사이 간격. 기본 `sm`. */
  gap?: number;
  testID?: string;
  /** 바깥 배치. */
  style?: StyleProp<ViewStyle>;
}>;

/** 홈 블록 하나 = canvas 위 카드 하나. 폭은 부모를 채운다. 누르는 곳은 카드 안의 행·버튼이다(카드 전체를 누르지 않는다). */
export function HomeCard({ shape = 'section', gap = spacing.sm, testID, style, children }: HomeCardProps) {
  const colors = useNativeColors();

  return (
    <View testID={testID} style={[{ ...SHAPES[shape], gap, borderCurve: 'continuous', backgroundColor: colors.card }, style]}>
      {children}
    </View>
  );
}

/** 카드 제목(굵은 17, 위아래 12 = 목록 행과 같은 높이). */
export function CardTitle({ title }: { title: string }) {
  return (
    <AppText variant="headline" accessibilityRole="header" style={{ paddingVertical: ROW_PADDING }}>
      {title}
    </AppText>
  );
}

/** 작은 알약 버튼 높이 36(+ 위아래 6 터치 여유 = 48, Android 최소). */
const PILL_HEIGHT = 36;
const PILL_SLOP = (48 - PILL_HEIGHT) / 2;

/**
 * 카드 오른쪽의 작은 회색 알약 버튼(토스 "내역", SOL "모든 지출 내역 모아보기"처럼 덜 중요한 이동): `tonal` 바탕 + 본문색 글자.
 * 대표 카드 위(`onHero`)에서는 어두운 막 + 흰 글자. 한 줄에 다 들어가지 않으면(큰 글꼴) 부모 줄바꿈 행이 금액 아래로 내린다.
 */
export function CardAction({ label, onPress, testID, onHero = false }: { label: string; onPress: () => void; testID: string; onHero?: boolean }) {
  const colors = useNativeColors();

  return (
    <AppPressable
      testID={testID}
      label={label}
      onPress={onPress}
      hitSlop={PILL_SLOP}
      style={{
        minHeight: PILL_HEIGHT,
        justifyContent: 'center',
        paddingHorizontal: spacing.sm + spacing.xs,
        borderRadius: PILL_HEIGHT / 2,
        backgroundColor: onHero ? colors.heroScrim : colors.tonal,
        overflow: 'hidden',
      }}>
      <AppText variant="subhead" tone={onHero ? 'onAction' : 'default'} center>
        {label}
      </AppText>
    </AppPressable>
  );
}

/** 배지 크기: 목록 행 36 = 글리프 20 + 사방 8, 격자·배너 48 = 24 + 12. */
const BADGES = {
  md: { icon: 20, padding: spacing.sm, borderRadius: radius.md },
  lg: { icon: 24, padding: spacing.sm + spacing.xs, borderRadius: radius.lg },
} as const;

/** 콘텐츠 아이콘의 범주 색(`colors.ts` `category*`). `neutral`은 도구·이동 아이콘(`tonal` 위 `secondaryText`). */
type Category = 'violet' | 'indigo' | 'teal' | 'amber' | 'green' | 'neutral';
/** 배지 색조: 범주, 바로 봐야 하는 일(`danger`), 같은 색 면 위에 놓는 뒤집힌 배지(`amberSolid`, 공지 배너). */
export type IconTone = 'danger' | 'amberSolid' | Category;

type Palette = ReturnType<typeof useNativeColors>;

/** 색조 → [글리프, 바탕] 토큰. 범주 색은 아이콘 전용이다(링크·선택 상태·본문 글자에 쓰지 않는다). */
const TONE_COLORS = {
  danger: ['danger', 'dangerSurface'],
  violet: ['categoryViolet', 'categoryVioletSurface'],
  indigo: ['categoryIndigo', 'categoryIndigoSurface'],
  teal: ['categoryTeal', 'categoryTealSurface'],
  amber: ['categoryAmber', 'categoryAmberSurface'],
  amberSolid: ['card', 'categoryAmber'],
  green: ['categoryGreen', 'categoryGreenSurface'],
  neutral: ['secondaryText', 'tonal'],
} as const satisfies Record<IconTone, readonly [keyof Palette, keyof Palette]>;

/**
 * 둥근 아이콘 배지(할 일 행·상단 이름표 `md`, 바로가기·배너 `lg`). 같은 크기라 여러 카드의 배지가 한 세로줄에 맞는다.
 * 바탕은 색조의 옅은 면, 글리프는 색조 색(토스 홈처럼 범주마다 색). 빨강 글리프는 `danger`에만 쓴다.
 */
export function IconBadge({ icon, tone = 'neutral', size = 'md' }: { icon: DecorativeIconProps['name']; tone?: IconTone; size?: keyof typeof BADGES }) {
  const colors = useNativeColors();
  const [glyph, surface] = TONE_COLORS[tone];
  const badge = BADGES[size];

  return (
    <View style={{ padding: badge.padding, borderRadius: badge.borderRadius, borderCurve: 'continuous', backgroundColor: colors[surface] }}>
      <AppIcon name={icon} size={badge.icon} color={colors[glyph]} />
    </View>
  );
}

/** 카드 안 행 구분선(1). 장식이라 `separator` 색. */
export function RowDivider() {
  const colors = useNativeColors();
  return <View style={{ height: 1, backgroundColor: colors.separator }} />;
}
