import type { NativeTextVariant } from './native-text.types';

/** variant별 Android(기본) 크기. Compose가 `fontSize`를 `sp`로 변환하므로 시스템 글자 크기를 따른다. */
export const TEXT_SIZES = {
  display: { fontSize: 34, fontWeight: '800' },
  figure: { fontSize: 20, fontWeight: '800' },
  largeTitle: { fontSize: 28, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '700' },
  headline: { fontSize: 17, fontWeight: '600' },
  label: { fontSize: 15, fontWeight: '600' },
  fieldLabel: { fontSize: 13, fontWeight: '700' },
  body: { fontSize: 16, fontWeight: '400' },
  subhead: { fontSize: 14, fontWeight: '400' },
  caption: { fontSize: 12, fontWeight: '400' },
} as const satisfies Record<NativeTextVariant, { fontSize: number; fontWeight: string }>;

