import ExpoModulesCore
import ExpoUI

/**
 * `FitRowView`를 @expo/ui 뷰로 등록한다(`@expo/ui` `Host` 안에서 다른 @expo/ui 요소와 함께 쓴다).
 * JS: `requireNativeView('FitRow', 'FitRowView')` (`src/shared/ui/fit-row.tsx`).
 */
public class FitRowModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FitRow")

    ExpoUIView(FitRowView.self)
  }
}
