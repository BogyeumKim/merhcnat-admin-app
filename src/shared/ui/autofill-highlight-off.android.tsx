import { requireNativeView } from 'expo';
import type { PropsWithChildren } from 'react';

/** 로컬 Expo 모듈 `modules/autofill`의 @expo/ui 뷰(Compose `LocalAutofillHighlightBrush` = 투명). */
const NativeAutofillHighlightOff = requireNativeView<PropsWithChildren>('Autofill', 'AutofillHighlightOffView');

/**
 * 자동 완성(Google 비밀번호 관리자, Samsung Pass)으로 채운 입력란의 노란 배경을 없앤다. 다른 금융 앱처럼 채운 값만 보인다.
 * 레이아웃 노드를 더하지 않고 부모 범위를 넘기므로 자식의 `weight` modifier가 그대로 동작한다. `Host` 안에서 쓴다.
 */
export function AutofillHighlightOff({ children }: PropsWithChildren) {
  return <NativeAutofillHighlightOff>{children}</NativeAutofillHighlightOff>;
}
