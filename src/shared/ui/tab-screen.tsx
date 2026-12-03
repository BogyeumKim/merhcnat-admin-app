import { HeaderShownContext } from 'expo-router/react-navigation';
import { use, type PropsWithChildren, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { spacing, useNativeColors, type ContentWidth } from '@/shared/theme';

import type { ColumnLayout } from './form-column';
import { NativeFormScroll } from './native-form-scroll';
import { NativeHost } from './native-host';

/**
 * `canvas` 화면(홈)의 카드 컬럼: 카드 사이 12, 좌우 16. 웹 탭(`--gutter` 16)과 같은 여백이라 탭을 오가도 카드 가장자리가 같은 자리에 온다.
 * 12는 4pt 그리드 값이지만 이곳에만 쓰여 토큰으로 두지 않는다.
 */
export const CANVAS_GAP = spacing.sm + spacing.xs;
const CANVAS_LAYOUTS: Record<ContentWidth, ColumnLayout> = {
  form: { gap: CANVAS_GAP, gutter: spacing.md, width: 'form' },
  dashboard: { gap: CANVAS_GAP, gutter: spacing.md, width: 'dashboard' },
};

/**
 * 탭 화면 본문: 로그인 전 화면처럼 네이티브(SwiftUI/Compose) 스크롤 Host 하나.
 *  `canvas`는 흰 카드가 놓이는 옅은 색 페이지 배경(홈)을 칠한다. `header`는 스크롤 위의 선택적 RN 노드(상단 바). children은 `@expo/ui` 컴포넌트여야 한다.
 *  상태 표시줄 인셋은 감싸는 뷰의 패딩이다. 네이티브 Stack 헤더가 보이면(설정, `/feature/[id]`) 콘텐츠가 이미 헤더 아래에서
 *  시작하므로 위쪽 인셋을 더하지 않는다(이중 여백 방지). 아래쪽은 safe area(Android 제스처 막대·내비게이션 바)를 본문 끝 여백에 더한다:
 *  지금 쓰는 곳(설정, 생체 인증, `/feature/[id]`)은 탭 바 없는 스택 화면이라 마지막 행이 제스처 막대에 붙었다(펼친 Fold, 2026-12-04).
 *  iOS는 SwiftUI 스크롤이 홈 인디케이터 인셋을 직접 적용한다(`NativeFormScroll` iOS는 `bottomInset`을 쓰지 않음).
 *  `contentWidth`는 본문 최대 폭 종류다: 기본 `form`(한 컬럼), 두 칸 대시보드는 `dashboard`(`useWindowLayout().dashboardColumns`).
 */
export function TabScreen({
  children,
  header,
  canvas = false,
  contentWidth = 'form',
}: PropsWithChildren<{ header?: ReactNode; canvas?: boolean; contentWidth?: ContentWidth }>) {
  const insets = useSafeAreaInsets();
  const topInset = useScreenTopInset();
  const headerShown = use(HeaderShownContext);
  const native = useNativeColors();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: canvas ? native.canvas : native.background,
        paddingTop: headerShown ? 0 : topInset,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}>
      {header}
      {/* 스크롤 영역을 헤더 아래에서 자른다: iOS SwiftUI 스크롤 내용은 Host 경계 밖(헤더 글자 아래)까지 그려졌다(Duo 실측). */}
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <NativeHost fill>
          <NativeFormScroll bottomInset={insets.bottom} layout={canvas ? CANVAS_LAYOUTS[contentWidth] : undefined}>
            {children}
          </NativeFormScroll>
        </NativeHost>
      </View>
    </View>
  );
}
