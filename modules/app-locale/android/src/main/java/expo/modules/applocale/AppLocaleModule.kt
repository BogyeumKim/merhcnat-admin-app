package expo.modules.applocale

import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * 앱 화면 언어(i18n)를 Android 앱별 언어(per-app language)로 맞춘다.
 * Compose `Text`는 문단 로캘을 기기 로캘에서 가져오므로, 기기가 영어이고 앱만 한국어면 `LineBreak.Heading`의
 * `WordBreak.Phrase`(한국어 어절 단위 줄바꿈)가 적용되지 않아 한글이 음절마다 끊긴다. 날짜 선택기 등 다른 네이티브 UI도 같은 로캘을 따른다.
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
