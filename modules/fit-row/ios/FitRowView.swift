import ExpoModulesCore
import ExpoUI
import SwiftUI

final class FitRowViewProps: UIBaseViewProps {
  /** 나란히 놓을 때 자식 사이 간격(pt). */
  @Field var spacing: Double = 0
  /** 위아래로 쌓을 때 자식 사이 간격(pt). */
  @Field var stackedSpacing: Double = 0
}

/**
 * 자식이 한 줄에 들어가면 나란히(`HStack`, 세로 가운데), 들어가지 않으면 위아래로(`VStack`, 앞쪽 정렬) 놓는다.
 * SwiftUI 표준 `ViewThatFits(in: .horizontal)`: 각 후보의 이상적 폭(글이 한 줄일 때의 폭)이 받은 폭에 들어가는 첫 후보를 고른다.
 * 그래서 글꼴 크기·언어·창 폭이 바뀌면 다시 판단한다(글꼴 배율 임계값 없음).
 *
 * - 두 후보 모두 같은 React 자식(`Children()`)을 그린다. SwiftUI 뷰는 값이라 두 곳에 그려도 되지만,
 *   UIKit 뷰를 담은 자식(`RNHostView` 등)은 한 곳에만 있을 수 있으므로 자식으로 두지 않는다.
 *   자식을 `AnyView(child)`로 다시 감싸면 죽었다(Duo 실측): `Children()`만 쓴다.
 * - `fixedSize(vertical: true)`: 행 높이를 자식 이상적 높이 중 최댓값으로 정해, `frame(maxHeight: .infinity)`인 칸이
 *   가장 높은 칸까지 늘어난다(짝 버튼 높이 맞춤, `EqualHeightRow`와 같은 패턴). 쌓을 때는 각 칸이 제 높이를 갖는다.
 */
struct FitRowView: ExpoSwiftUI.View {
  @ObservedObject var props: FitRowViewProps

  var body: some View {
    ViewThatFits(in: .horizontal) {
      HStack(alignment: .center, spacing: CGFloat(props.spacing)) {
        Children()
      }
      .fixedSize(horizontal: false, vertical: true)

      VStack(alignment: .leading, spacing: CGFloat(props.stackedSpacing)) {
        Children()
      }
      .fixedSize(horizontal: false, vertical: true)
    }
  }
}
