import { Column } from '@expo/ui';
import { ScrollView } from '@expo/ui/swift-ui';
import { defaultScrollAnchorForRole, scrollDismissesKeyboard } from '@expo/ui/swift-ui/modifiers';

import { PINNED_FOOTER_MIN_HEIGHT, spacing, useWindowLayout } from '@/shared/theme';

import { FormColumn } from './form-column';
import { FormFooter } from './form-footer';
import type { NativeFormScrollProps } from './native-form-scroll.types';

const SCROLL_MODIFIERS = [scrollDismissesKeyboard('interactively')];
/**
 * 스크롤 끝 `footer`: 키보드가 올라와 보이는 높이가 줄면 아래 끝을 기준으로 남겨 주요 버튼이 키보드 위에 보인다
 * (iOS 18+ `defaultScrollAnchor(.bottom, for: .sizeChanges)`, 그 아래는 무시). 처음 위치는 그대로 맨 위.
 */
const INLINE_FOOTER_SCROLL_MODIFIERS = [...SCROLL_MODIFIERS, defaultScrollAnchorForRole('bottom', 'sizeChanges')];

/**
 * `Host` 안에 네이티브로 그리는 스크롤 폼 본문 (iOS).
 *  범용 `ScrollView`가 아니라 SwiftUI `ScrollView`를 직접 쓴다: `@expo/ui` 58.0.23의 범용 iOS `ScrollView`는 자식을 일반 SwiftUI `VStack`으로
 *  감싸 그 아래 모든 요소의 퍼센트 크기가 꺼지므로 `width: '100%'`가 콘텐츠 너비로 줄어든다. SwiftUI `ScrollView`는 자식 퍼센트를 뷰포트 기준으로 계산한다.
 *  키보드: SwiftUI `ScrollView`는 키보드 safe area를 따르고(Host는 `ignoreSafeArea`를 설정하지 않음),
 *  `scrollDismissesKeyboard`(iOS 16+)로 키보드를 드래그해 내릴 수 있다. `footer`가 있으면 컬럼 전체가 키보드 위로 줄어 푸터가 계속 보인다.
 *  홈 인디케이터 인셋은 SwiftUI가 직접 적용하므로 여기서 `bottomInset`은 쓰지 않는다.
 *  `footer`를 고정하지 않고 스크롤 맨 끝에 두는 경우(`inlineFooter`): 손쉬운 사용 글꼴(`isLargeText`)과 낮은 창(`PINNED_FOOTER_MIN_HEIGHT` 미만).
 *  낮은 창: iOS는 포커스된 입력란을 키보드 위 끝 기준으로만 보이게 스크롤해, 고정 `footer`가 그 칸을 가렸다(펼친 iPhone Duo).
 *  `footer`가 스크롤 안에 있으면 스크롤 뷰가 키보드 바로 위까지 닿아 포커스된 칸이 온전히 보인다. 키보드 여부가 아니라 창 높이로 정한다:
 *  포커스 중 같은 트리의 구조를 바꾸면 키보드가 닫힐 수 있다(Android 실측, `BrandedFormScreen` 히어로 주석).
 */
export function NativeFormScroll({ children, layout, footer }: NativeFormScrollProps) {
  const { isLargeText, height } = useWindowLayout();
  const inlineFooter = footer != null && (isLargeText || height < PINNED_FOOTER_MIN_HEIGHT);
  const pinnedFooter = footer != null && !inlineFooter;
  const footerBlock = <FormFooter bottomPadding={spacing.md}>{footer}</FormFooter>;

  // 본문(children)까지의 트리는 `footer` 위치와 상관없이 같다: 창 높이·글꼴로 고정↔스크롤 끝이 바뀌어도 입력란이 다시 마운트되지 않는다.
  return (
    <Column style={{ width: '100%', height: '100%' }}>
      <ScrollView modifiers={inlineFooter ? INLINE_FOOTER_SCROLL_MODIFIERS : SCROLL_MODIFIERS}>
        <Column style={{ width: '100%' }}>
          <FormColumn layout={layout} bottomPadding={inlineFooter ? 0 : spacing.md}>{children}</FormColumn>
          {inlineFooter ? footerBlock : null}
        </Column>
      </ScrollView>
      {pinnedFooter ? footerBlock : null}
    </Column>
  );
}
