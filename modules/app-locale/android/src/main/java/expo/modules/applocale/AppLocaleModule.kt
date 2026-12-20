package expo.modules.applocale

import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * 앱 화면 언어(i18n)를 `AppCompatDelegate`로 Android 앱별 언어(per-app language)에 맞춘다.
 * Compose UI(텍스트, 날짜 선택기 등)는 기기 로캘을 따르므로, 기기가 영어이고 앱만 한국어여도 한국어 로캘로 그리게 한다.
 * `AppCompatDelegate`는 Android 13+에서 시스템 `LocaleManager`(앱 언어 설정에 저장)를, 그 아래에서는 앱 프로세스 설정을 쓴다.
 * MainActivity가 `locale|layoutDirection`을 `configChanges`로 처리하므로 액티비티를 다시 만들지 않는다.
 */
class AppLocaleModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AppLocale")

    AsyncFunction("setApplicationLanguageAsync") { languageTag: String ->
      val locales = LocaleListCompat.forLanguageTags(languageTag)
      if (AppCompatDelegate.getApplicationLocales() != locales) {
        AppCompatDelegate.setApplicationLocales(locales)
      }
    }.runOnQueue(Queues.MAIN)
  }
}
