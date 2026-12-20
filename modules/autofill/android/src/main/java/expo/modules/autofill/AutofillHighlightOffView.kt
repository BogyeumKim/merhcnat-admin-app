package expo.modules.autofill

import androidx.compose.foundation.text.LocalAutofillHighlightBrush
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import expo.modules.kotlin.views.ComposeProps
import expo.modules.kotlin.views.FunctionalComposableScope
import expo.modules.kotlin.views.OptimizedComposeProps

@OptimizedComposeProps
class AutofillHighlightOffProps : ComposeProps

private val NO_HIGHLIGHT = SolidColor(Color.Transparent)

/**
 * 자동 완성으로 채운 입력란의 노란 배경을 없앤다. Compose 기본값은 고정 색(`autofillHighlightColor()` = 0x4DFFEB3B)이라
 * 테마 속성(`android:autofilledHighlight`, View 입력란 전용)으로는 바뀌지 않고, 공식 방법은 `LocalAutofillHighlightBrush`
 * (Compose 1.12, 이전 `LocalAutofillHighlightColor`는 deprecated)를 제공하는 것이다. @expo/ui 58.1에는 이 값이 없다.
 * @expo/ui `CompositionLocalProvider`처럼 부모 범위를 그대로 넘겨 자식의 `weight` 등이 유지된다.
 */
@Composable
fun FunctionalComposableScope.AutofillHighlightOffContent(@Suppress("UNUSED_PARAMETER") props: AutofillHighlightOffProps) {
  CompositionLocalProvider(LocalAutofillHighlightBrush provides NO_HIGHLIGHT) {
    Children(composableScope)
  }
}
