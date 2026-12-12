import type { PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useNativeColors, useWindowLayout } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import type { DecorativeIconProps } from '@/shared/ui/decorative-icon.types';

/**
 * 카드 모양 단계(디자인 시안 `Home.dc`): 맨 위 대표 카드는 한 단계 크게(28), 일반 카드는 웹 탭 카드와 같은 24.
 * 그림자·테두리 없이 canvas와 카드 바탕색 차이로만 나눈다(웹 `Card`와 같음).
 */
/** 모든 카드의 안쪽 좌우 여백(20). 카드마다 같아야 글자가 한 세로줄에 맞는다(상단 이름표·약관 줄도 이 줄에 맞춘다). */
export const CARD_INSET = spacing.md + spacing.xs;
/** 행·링크의 위아래 여백: 한 줄 글자와 합쳐 44 터치 높이. */
export const ROW_PADDING = spacing.sm + spacing.xs;
/** 배지 + 글 + 끝 표시 목록 행(확인할 일·바로가기). 줄바꿈을 허용해 `RowBadge`가 손쉬운 사용 글꼴에서 한 줄을 차지할 수 있게 한다. */
export const LIST_ROW = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm + spacing.xs, paddingVertical: ROW_PADDING } as const;

const SHAPES = {
  // 맨 아래 줄("HH:mm 기준 ↻", 44 터치 높이)이 위아래 여백을 이미 가져 아래 여백을 줄인다(보이는 여백은 위와 비슷하다).
  hero: { borderRadius: radius.hero, paddingTop: spacing.lg, paddingBottom: spacing.sm, paddingHorizontal: CARD_INSET },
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
    <AppText variant="headline" style={{ paddingVertical: ROW_PADDING }}>
      {title}
    </AppText>
  );
}

/** 작은 알약 버튼 높이 36(+ 위아래 4 터치 여유 = 44). */
const PILL_HEIGHT = 36;
const PILL_SLOP = (44 - PILL_HEIGHT) / 2;

/**
 * 카드 오른쪽의 작은 회색 알약 버튼(토스 "내역", SOL "모든 지출 내역 모아보기"처럼 덜 중요한 이동): `tonal` 바탕 + 본문색 글자.
 * 한 줄에 다 들어가지 않으면(큰 글꼴) 부모 줄바꿈 행이 금액 아래로 내린다.
 */
export function CardAction({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) {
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
        backgroundColor: colors.tonal,
        overflow: 'hidden',
      }}>
      <AppText variant="subhead" center>
        {label}
      </AppText>
    </AppPressable>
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

/** 색조의 글리프·바탕 색. */
function useToneColors(tone: IconTone) {
  const colors = useNativeColors();
  const [glyph, surface] = TONE_COLORS[tone];
  return { glyph: colors[glyph], surface: colors[surface] };
}

/**
 * 행 앞의 둥근 아이콘 배지(확인할 일·바로가기 행, 첫 결제 안내). 같은 크기라 여러 카드의 배지가 한 세로줄에 맞는다.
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
 * 목록 행(`LIST_ROW`)에서 한 줄을 다 차지할 요소의 스타일. 손쉬운 사용 글꼴(`isLargeText`)에서만 값이 있다:
 * Apple HIG는 접근성 크기에서 나란한 요소를 쌓고(설정 앱 행도 값이 제목 아래로 내려간다), M3는 리플로한다.
 * 나란히 두면 접힌 Duo AX5에서 글 칸이 약 170pt라 "payme/nts"처럼 단어가 쪼개졌다(실측).
 */
export function useRowLine() {
  const { isLargeText } = useWindowLayout();
  return isLargeText ? FULL_LINE : null;
}
const FULL_LINE = { flexBasis: '100%' } as const;

/** 목록 행 맨 앞 배지: 손쉬운 사용 글꼴이면 배지만 한 줄(`useRowLine`), 글은 다음 줄에서 넓게 흐른다. */
export function RowBadge(props: { icon: DecorativeIconProps['name']; tone?: IconTone }) {
  return (
    <View style={[{ alignItems: 'flex-start' }, useRowLine()]}>
      <IconBadge {...props} />
    </View>
  );
}

/**
 * 카드 안 빈 상태 한 줄: 중립 아이콘(18) + 보조색 문구. 무엇이 비었는지 글로 전한다.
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
