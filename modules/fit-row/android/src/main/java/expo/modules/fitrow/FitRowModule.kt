package expo.modules.fitrow

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.ui.ExpoUIView

/**
 * `FitRowView`를 @expo/ui 뷰로 등록한다(`@expo/ui` `Host` 안에서 다른 @expo/ui 요소와 함께 쓴다).
 * JS: `requireNativeView('FitRow', 'FitRowView')` (`src/shared/ui/fit-row.tsx`).
 */
class FitRowModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FitRow")

    ExpoUIView<FitRowProps>("FitRowView") {
      Content { props ->
        FitRowContent(props)
      }
    }
  }
}
