package expo.modules.autofill

import android.os.Build
import android.view.autofill.AutofillManager
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.ui.ExpoUIView

/**
 * Android 자동 완성 세션을 제출(commit)해 비밀번호 관리자(Google, Samsung Pass)가 저장을 제안하게 한다.
 * Compose 문서(Autofill in Compose, "Save data explicitly"): 저장은 commit 또는 화면 이탈 때 일어난다. 로그인 화면은
 * 인증번호 시트 아래에 남아 있어 그 시트의 입력란이 같은 세션에 새 요청을 보내면, 프레임워크가 이미 입력된 값을 초기값으로 보고
 * "바뀐 값 없음"으로 저장을 건너뛴다(에뮬레이터 API 35 로그 `showSaveLocked ... atLeastOneChanged=false`). 그래서 로그인 성공 직후 commit한다.
 * 액티비티당 세션은 하나이므로 Compose `LocalAutofillManager.commit()`과 같은 플랫폼 `AutofillManager.commit()`을 부른다.
 */
class AutofillModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Autofill")

    AsyncFunction("commitAsync") {
      // 자동 완성 프레임워크는 Android 8.0(API 26)부터 있다(앱 minSdk 24).
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        appContext.currentActivity?.getSystemService(AutofillManager::class.java)?.commit()
      }
      Unit
    }.runOnQueue(Queues.MAIN)

    // @expo/ui `Host` 안에서 쓰는 뷰. JS: `src/shared/ui/autofill-highlight-off.android.tsx`.
    ExpoUIView<AutofillHighlightOffProps>("AutofillHighlightOffView") {
      Content { props ->
        AutofillHighlightOffContent(props)
      }
    }
  }
}
