import { Column, ScrollView } from '@expo/ui';
import { fillMaxWidth, imePadding, weight } from '@expo/ui/jetpack-compose/modifiers';

import { useKeyboardInset } from '@/shared/lib/use-keyboard-inset';
import { PINNED_FOOTER_MIN_HEIGHT, spacing, useWindowLayout } from '@/shared/theme';

import { FormColumn } from './form-column';
import { FormFooter } from './form-footer';
import type { NativeFormScrollProps } from './native-form-scroll.types';

/**
 * 스크롤 영역은 항상 부모 폭을 꽉 채운다(`fillMaxWidth`). universal `ScrollView`(Android)는 폭 지정이 없으면
 * 느슨한 제약(min 0)을 받아 내용 폭(528)으로 줄고 부모 왼쪽에 붙는다: 그 안의 `width: '100%'`는 정확한 폭이 있을 때만 풀린다.
 * 그래서 넓은 시트·창에서 본문은 왼쪽, 푸터(정확한 폭의 컬럼 안)는 가운데로 어긋났다. 폭을 채우면 본문도 푸터와 똑같이 가운데 정렬된다.
 * 폰(부모 폭 < 528)은 원래도 컬럼이 부모 폭이라 결과가 같다.
 */
const IME = [imePadding()];
/** 컬럼 안에서 스크롤 영역은 푸터가 남긴 높이를 차지한다. */
const FILL_COLUMN = [fillMaxWidth(), weight(1)];

/**
 * `Host` 안에 네이티브로 그리는 스크롤 폼 본문 (Android).
 *  키보드: Compose의 `imePadding()`이 키보드 높이만큼 스크롤 영역을 줄이고, Compose 텍스트 필드는 스크롤되는 부모 안에서
 *  커서를 화면에 보이게 한다. JS 키보드 리스너는 없다. `footer`가 있으면 `imePadding()`을 컬럼 전체에 적용해 푸터가 키보드 위로 올라온다.
 *  `bottomInset`(내비게이션 바)은 콘텐츠 안쪽 패딩이다: Host가 바 아래까지 확장되고(edge-to-edge)
 *  키보드가 닫혀 있으면 `imePadding()`은 0이다. 열려 있는 동안은 IME 인셋이 내비게이션 바 높이를 포함하므로, 고정 `footer`의
 *  아래 여백에서 바 높이를 뺀다(빼지 않으면 키보드 위로 3버튼 48dp만큼 더 떠 있었다, Pixel 실측). Compose 표준 해법
 *  (`navigationBarsPadding().imePadding()`로 인셋 소비)은 `@expo/ui` 58.2.0에도 modifier가 없어 쓸 수 없다(`imePadding`만 노출).
 *  손쉬운 사용 글꼴(`isLargeText`)과 낮은 창의 전체 화면 폼(`fullWindow`)에서는 `footer`를 고정하지 않고 스크롤 맨 끝에 둔다(`native-form-scroll.types.ts`).
 */
export function NativeFormScroll({ children, layout, bottomInset, footer, fullWindow = false }: NativeFormScrollProps) {
  const { isLargeText, height } = useWindowLayout();
  const inlineFooter = footer != null && (isLargeText || (fullWindow && height < PINNED_FOOTER_MIN_HEIGHT));
  const pinnedFooter = footer != null && !inlineFooter;
  const keyboardOpen = useKeyboardInset() > 0;
  const footerBlock = <FormFooter bottomPadding={(pinnedFooter && keyboardOpen ? 0 : bottomInset) + spacing.md}>{footer}</FormFooter>;

  // 본문(children)까지의 트리는 `footer` 위치와 상관없이 같다: 창 높이·글꼴로 고정↔스크롤 끝이 바뀌어도(접기·펼치기) 입력란이 다시 마운트되지 않는다.
  return (
    <Column modifiers={IME} style={{ width: '100%', height: '100%' }}>
      <ScrollView modifiers={FILL_COLUMN}>
        <Column style={{ width: '100%' }}>
          <FormColumn layout={layout} bottomPadding={footer == null ? bottomInset + spacing.md : inlineFooter ? spacing.sm : spacing.md}>
            {children}
          </FormColumn>
          {inlineFooter ? footerBlock : null}
        </Column>
      </ScrollView>
      {pinnedFooter ? footerBlock : null}
    </Column>
  );
}
