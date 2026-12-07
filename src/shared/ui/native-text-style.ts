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

/**
 * Compose `Text`의 한글 줄바꿈. 기본(`LineBreak.Simple`)은 `WordBreak.Default`라 한글을 음절마다 끊는다("결/제").
 * `heading`은 `WordBreak.Phrase`를 켜는 유일한 preset이고, Android 15+는 한국어 로캘에서 Phrase를
 * 띄어쓰기(어절) 단위 줄바꿈으로 처리한다(CSS `word-break: keep-all`과 같은 결과, `LineBreakConfig` 문서).
 * 한 어절이 줄보다 넓으면 그때만 음절에서 끊긴다.
 * `heading`은 줄 길이도 고르게 맞춰(Balanced) 두 줄 문단이 폭의 절반에서 끊기므로 짧은 제목·라벨·버튼에만 쓴다.
 * 여러 줄 본문(`PARAGRAPH_VARIANTS`, 대화상자 본문)은 폭을 다 쓰는 기본 줄바꿈이다(한글이 음절에서 끊길 수 있음, 2026-12-07 결정).
 */
export const WORD_LINE_BREAK = 'heading' as const;

/** 여러 줄 본문 variant: `WORD_LINE_BREAK`를 쓰지 않는다. */
export const PARAGRAPH_VARIANTS: ReadonlySet<NativeTextVariant> = new Set(['body', 'subhead', 'caption']);
