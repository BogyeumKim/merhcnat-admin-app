import type { PropsWithChildren, ReactNode } from 'react';

import { spacing, useNativeColors, useWindowLayout } from '@/shared/theme';

import { BrandHero, useHeroAsideInset } from './brand-hero';
import { PlainFormScreen } from './plain-form-screen';

type BrandedFormScreenProps = PropsWithChildren<{
  /** 스크롤되는 폼 아래, 키보드 위에 고정되는 영역 (주요 액션). `@expo/ui` 요소. */
  footer?: ReactNode;
  /** 로고 아래에 브랜드 태그라인을 표시한다. */
  tagline?: boolean;
}>;

/**
 * 로그인 전 폼 화면 셸: `PlainFormScreen`(배경 + safe area + 네이티브 스크롤 Host) + 브랜드 히어로(`aside`).
 *  넓은 창은 왼쪽 히어로 · 오른쪽 폼 두 칸, 폰은 히어로가 스크롤 안 첫 요소인 한 컬럼이다(칸 수는 `PlainFormScreen`이 정한다).
 *  children과 `footer`는 `@expo/ui` 컴포넌트여야 한다. 네이티브 스크롤 뷰가 키보드와 큰 시스템 글자를 처리한다.
 */
export function BrandedFormScreen({ children, footer, tagline = false }: BrandedFormScreenProps) {
  const { isShort, isLargeText } = useWindowLayout();
  const colors = useNativeColors();
  // 이전: 히어로 아래 패딩 + 폼 위 패딩(md). 지금은 그 사이가 컬럼 간격(md)이라 태그라인이 있으면 lg를 더한다.
  const asideInset = useHeroAsideInset(tagline ? spacing.lg : 0);
  // 낮은 창(휴대폰 가로)은 기본 글꼴에서만 히어로를 빼서 스크롤이 생기지 않게 한다.
  // 손쉬운 사용 글꼴에서는 어차피 스크롤하므로 보인다(숨기면 내용이 사라진다).
  // 키보드가 떠도 빼지 않는다: 포커스 중 같은 네이티브 트리에서 앞 형제를 빼면 Android에서 키보드가 바로 닫혔다(Gboard 실측).
  const showHero = !isShort || isLargeText;

  return (
    <PlainFormScreen wash={colors.actionSurface} footer={footer} aside={showHero ? <BrandHero tagline={tagline} /> : undefined} asideInset={asideInset}>
      {children}
    </PlainFormScreen>
  );
}
