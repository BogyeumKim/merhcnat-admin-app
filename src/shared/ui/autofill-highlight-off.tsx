import type { PropsWithChildren } from 'react';

/** iOS는 자동 완성으로 채운 칸에 배경색을 칠하지 않는다. Android 구현은 `.android.tsx`. */
export function AutofillHighlightOff({ children }: PropsWithChildren) {
  return children;
}
