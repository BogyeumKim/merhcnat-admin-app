import { spacing } from '@/shared/theme';

/** 14pt 줄(약 20pt) 위아래 12pt = 44pt 터치 높이 (HIG 최소). */
export const LINK_TOUCH_PADDING = spacing.sm + spacing.xs;

export type LinkTextProps = {
  children: string;
  onPress: () => void;
  testID?: string;
  /** `strong`은 본문색(어두운) 링크(재전송 같은 액션), 기본값은 차분한 회색 링크. */
  tone?: LinkTone;
};

export type LinkTone = 'quiet' | 'strong';

/** 톤별 글자색(`useNativeColors()` 키). */
export const LINK_TONE_COLOR = { quiet: 'secondaryText', strong: 'text' } as const satisfies Record<LinkTone, string>;
