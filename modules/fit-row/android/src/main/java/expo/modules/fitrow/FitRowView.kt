package expo.modules.fitrow

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import expo.modules.kotlin.views.ComposeProps
import expo.modules.kotlin.views.FunctionalComposableScope
import expo.modules.kotlin.views.OptimizedComposeProps
import expo.modules.ui.ModifierList
import expo.modules.ui.ModifierRegistry
import expo.modules.ui.UIComposableScope

@OptimizedComposeProps
data class FitRowProps(
  /** 나란히 놓을 때 자식 사이 간격(dp). */
  val spacing: Double = 0.0,
  /** 위아래로 쌓을 때 자식 사이 간격(dp). */
  val stackedSpacing: Double = 0.0,
  /**
   * 나란할 때 모든 자식이 같은 폭(짝 버튼). Compose에서는 칸의 `weight(1)`이 같은 폭과
   * 판단 기준(넓은 쪽 × 개수, `Row`의 최대 고유 폭)을 이미 만들어, iOS와 같은 prop만 받는다.
   */
  val equalWidths: Boolean = false,
  val modifiers: ModifierList = emptyList()
) : ComposeProps

/**
 * iOS `ViewThatFits(in: .horizontal)`와 같은 판단: 자식이 한 줄에 들어가면 `Row`(세로 가운데), 아니면 `Column`(앞쪽 정렬).
 * "들어간다" = `Row` 후보의 최대 고유 폭(글이 한 줄일 때의 폭) ≤ 받은 폭. 글꼴 크기·언어·창 폭이 바뀌면 다시 판단한다.
 *
 * `FlowRow`를 쓰지 않는 이유: `weight`를 준 항목은 줄바꿈 판단에 최소 고유 폭(한글은 한 음절 폭)을 써서 큰 글꼴에서도
 * 한 줄에 남고, `weight` 없이는 짝 버튼 반반 폭·값 오른쪽 정렬을 만들 수 없다(Compose `FlowLayout.measureAndCache`).
 * 여기서는 `Row`가 `weight`를 그대로 풀어 준다: `weight(1)` 짝 두 개의 최대 고유 폭은 (넓은 쪽 × 2 + 간격)이라
 * "반 폭에 한 줄로 들어가는가"가 곧 판단 기준이 된다.
 *
 * - 두 후보가 같은 자식(`Children`)을 그리고, 고른 후보만 측정·배치한다. `Row`·`Column`·`Layout`은 inline이라
 *   두 `Children` 호출이 같은 recompose 범위에 있어 자식 추가·삭제 때 함께 다시 그려진다.
 *   Android `View`를 담은 자식(`RNHostView` 등)은 한 곳에만 있을 수 있으므로 자식으로 두지 않는다.
 * - `Column` 후보에는 행 범위를 주지 않는다: 자식의 `weight`가 세로 채움이 되어 시트 높이까지 늘어나지 않게.
 */
@Composable
fun FunctionalComposableScope.FitRowContent(props: FitRowProps) {
  Layout(
    modifier = ModifierRegistry.applyModifiers(props.modifiers, appContext, composableScope, globalEventDispatcher),
    content = {
      Row(
        horizontalArrangement = Arrangement.spacedBy(props.spacing.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        Children(UIComposableScope(rowScope = this@Row))
      }
      Column(
        verticalArrangement = Arrangement.spacedBy(props.stackedSpacing.dp),
        horizontalAlignment = Alignment.Start
      ) {
        Children(UIComposableScope())
      }
    }
  ) { measurables, constraints ->
    val (row, column) = measurables
    val fits = row.maxIntrinsicWidth(Constraints.Infinity) <= constraints.maxWidth
    val placeable = (if (fits) row else column).measure(constraints)
    layout(placeable.width, placeable.height) {
      placeable.place(0, 0)
    }
  }
}
