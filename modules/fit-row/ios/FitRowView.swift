import ExpoModulesCore
import ExpoUI
import SwiftUI

final class FitRowViewProps: UIBaseViewProps {
  /** 나란히 놓을 때 자식 사이 간격(pt). */
  @Field var spacing: Double = 0
  /** 위아래로 쌓을 때 자식 사이 간격(pt). */
  @Field var stackedSpacing: Double = 0
  /** 나란할 때 모든 자식이 같은 폭(짝 버튼). 한 줄에 들어가는지도 "가장 넓은 자식 × 개수"로 판단한다. */
  @Field var equalWidths: Bool = false
}

/**
 * 자식이 한 줄에 들어가면 나란히(세로 가운데), 들어가지 않으면 위아래로(`VStack`, 앞쪽 정렬) 놓는다.
 * SwiftUI 표준 `ViewThatFits(in: .horizontal)`: 각 후보의 이상적 폭(글이 한 줄일 때의 폭)이 받은 폭에 들어가는 첫 후보를 고른다.
 * 그래서 글꼴 크기·언어·창 폭이 바뀌면 다시 판단한다(글꼴 배율 임계값 없음).
 *
 * - 같은 폭 짝(`equalWidths`)은 `HStack` 대신 `EqualWidthHStackLayout`(Apple WWDC22 "Compose custom layouts with SwiftUI"의
 *   같은 폭 스택 + `ViewThatFits` 예제와 같은 방식)을 쓴다. `HStack`은 이상적 폭의 합으로 "들어간다"고 판단한 뒤
 *   남는 폭을 반씩 나눠, 긴 쪽 라벨이 반 폭에서 줄바꿈되었다(펼친 Duo AX5 실측: 310 + 162 + 8 ≤ 480).
 * - 두 후보 모두 같은 React 자식(`Children()`)을 그린다. SwiftUI 뷰는 값이라 두 곳에 그려도 되지만,
 *   UIKit 뷰를 담은 자식(`RNHostView` 등)은 한 곳에만 있을 수 있으므로 자식으로 두지 않는다.
 *   자식을 `AnyView(child)`로 다시 감싸면 죽었다(Duo 실측): `Children()`만 쓴다.
 * - `fixedSize(vertical: true)`: 행 높이를 자식 이상적 높이 중 최댓값으로 정해, `frame(maxHeight: .infinity)`인 칸이
 *   가장 높은 칸까지 늘어난다(짝 버튼 높이 맞춤). 쌓을 때는 각 칸이 제 높이를 갖는다.
 */
struct FitRowView: ExpoSwiftUI.View {
  @ObservedObject var props: FitRowViewProps

  private var rowLayout: AnyLayout {
    let spacing = CGFloat(props.spacing)
    return props.equalWidths
      ? AnyLayout(EqualWidthHStackLayout(spacing: spacing))
      : AnyLayout(HStackLayout(alignment: .center, spacing: spacing))
  }

  var body: some View {
    ViewThatFits(in: .horizontal) {
      rowLayout {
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

/**
 * 자식을 같은 폭 칸에 나란히 둔다. 이상적 폭 = 가장 넓은 자식의 이상적 폭 × 개수 + 간격(`ViewThatFits`의 판단 기준),
 * 폭을 받으면 그 폭을 똑같이 나눈다. 높이는 가장 높은 칸이고 모든 칸에 그 높이를 제안한다(같은 높이).
 */
struct EqualWidthHStackLayout: Layout {
  let spacing: CGFloat

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard !subviews.isEmpty else { return .zero }
    let cellWidth = cellWidth(for: proposal.width, subviews: subviews)
    let height = subviews
      .map { $0.sizeThatFits(ProposedViewSize(width: cellWidth, height: proposal.height)).height }
      .max() ?? 0
    return CGSize(width: cellWidth * CGFloat(subviews.count) + totalSpacing(subviews), height: height)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let cellWidth = cellWidth(for: bounds.width, subviews: subviews)
    let cellProposal = ProposedViewSize(width: cellWidth, height: bounds.height)
    var x = bounds.minX
    for subview in subviews {
      subview.place(at: CGPoint(x: x, y: bounds.minY), anchor: .topLeading, proposal: cellProposal)
      x += cellWidth + spacing
    }
  }

  /** 받은 폭이 있으면 똑같이 나누고, 없으면(이상적 크기 질의) 가장 넓은 자식의 이상적 폭. */
  private func cellWidth(for width: CGFloat?, subviews: Subviews) -> CGFloat {
    if let width, width.isFinite {
      return max(0, (width - totalSpacing(subviews)) / CGFloat(subviews.count))
    }
    return subviews.map { $0.sizeThatFits(.unspecified).width }.max() ?? 0
  }

  private func totalSpacing(_ subviews: Subviews) -> CGFloat {
    spacing * CGFloat(max(0, subviews.count - 1))
  }
}
