import { useNativeColors } from '@/shared/theme';

/** 상태 색조(중립·주의·위험) 또는 범주 색조. 아이콘 배지와 상태 그림에만 쓴다(글자·링크 색이 아니다). */
export type Tone = 'neutral' | 'warning' | 'danger' | 'violet' | 'indigo' | 'teal' | 'amber' | 'green';

type Palette = ReturnType<typeof useNativeColors>;

/** 색조 → [글리프, 옅은 바탕] 토큰. */
const TONE_TOKENS = {
  neutral: ['secondaryText', 'tonal'],
  warning: ['warning', 'warningSurface'],
  danger: ['danger', 'dangerSurface'],
  violet: ['categoryViolet', 'categoryVioletSurface'],
  indigo: ['categoryIndigo', 'categoryIndigoSurface'],
  teal: ['categoryTeal', 'categoryTealSurface'],
  amber: ['categoryAmber', 'categoryAmberSurface'],
  green: ['categoryGreen', 'categoryGreenSurface'],
} as const satisfies Record<Tone, readonly [keyof Palette, keyof Palette]>;

/**
 * 색조의 글리프·옅은 바탕 색과, 색을 꽉 채운 면(`fill`)과 그 위 아이콘 색(`onFill`: 다크 글리프 색은 밝아 어두운 아이콘을 얹는다).
 * 주의·호박색 글리프는 옅은 바탕 위 대비 때문에 짙은 갈색이라, 채운 면에는 밝은 주황(`chart2`, 흰 아이콘 3.3:1, 비텍스트 3:1 충족)을 쓴다.
 */
export function useToneColors(tone: Tone) {
  const colors = useNativeColors();
  const [glyph, surface] = TONE_TOKENS[tone];
  const orange = tone === 'warning' || tone === 'amber';
  return {
    glyph: colors[glyph],
    surface: colors[surface],
    fill: orange ? colors.chart2 : colors[glyph],
    onFill: colors.scheme === 'dark' && !orange ? colors.background : colors.onAction,
  };
}
