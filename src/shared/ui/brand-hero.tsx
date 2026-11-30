import { Column } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { spacing, useWindowLayout } from '@/shared/theme';

import { BrandLogoHost } from './brand-logo';
import { NativeText } from './native-text';
import type { AsideInset } from './plain-form-screen';

/**
 * 헤더 없는 브랜드 화면(로그인, 차단 화면)의 첫 요소 위 여백. 모든 화면이 이 값 하나를 쓴다.
 *  넓은 창은 화면 높이의 1/10 지점부터 시작해 빈 위쪽이 답답하지 않게 한다. 그 외는 `spacing.xl`.
 *  safe area·창 컨트롤 여백(`useScreenTopInset()`)은 포함하지 않는다.
 */
export function useHeroTopSpacing(): number {
  const { isWide, height } = useWindowLayout();
  return isWide ? Math.max(spacing.xl, Math.round(height * 0.1)) : spacing.xl;
}

/**
 * 로고로 시작하는 `aside`(로그인 히어로, 차단 화면 로고 + 상태 헤더)의 여백(한 컬럼은 폼 스크롤 첫 요소, 두 칸은 왼쪽 칸).
 *  위: `FormColumn` 위 패딩(md)을 빼서 첫 요소가 `useHeroTopSpacing()` 높이에서 시작(두 칸은 오른쪽 첫 입력란도 같은 높이). 아래: 폼과의 추가 간격(컬럼 간격 md 위에 더함).
 */
export function useHeroAsideInset(bottom: number): AsideInset {
  return { top: useHeroTopSpacing() - spacing.md, bottom };
}

/**
 * 로그인 히어로(로고 + 문구). `PlainFormScreen`의 `aside`로 넘긴다: 한 컬럼(폰)은 폼 스크롤 **안** 첫 요소, 넓은 창은 왼쪽 칸.
 *  큰 글꼴에서도 숨기지 않고 폼과 함께 스크롤된다. 로고는 장식 크기 고정(글꼴 배율 무시), 문구는 시스템 글꼴을 따라 줄바꿈한다.
 *  바깥 위아래 여백은 셸이 `asideInset`(`useHeroAsideInset`)으로 준다.
 */
export function BrandHero({ tagline }: { tagline: boolean }) {
  const { t } = useTranslation();
  const { isWide } = useWindowLayout();
  const logoHeight = tagline ? (isWide ? 44 : 36) : 24;

  return (
    <Column alignment="start" spacing={spacing.md} style={{ width: '100%' }}>
      <BrandLogoHost height={logoHeight} />
      {tagline ? (
        <Column style={{ width: '100%' }}>
          <NativeText variant="title">{t('auth.tagline')}</NativeText>
        </Column>
      ) : null}
    </Column>
  );
}
