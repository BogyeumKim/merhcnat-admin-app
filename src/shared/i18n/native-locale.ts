import { type NativeModule, requireOptionalNativeModule } from 'expo';

/**
 * 로컬 Expo 모듈 `modules/app-locale`(Android 전용). 앱 화면 언어를 Android 앱별 언어로 맞춘다.
 * Compose `Text`는 기기 로캘로 줄바꿈하므로, 기기가 영어이고 앱만 한국어면 한국어 어절 단위 줄바꿈
 * (`WORD_LINE_BREAK`, `shared/ui/native-text-style.ts`)이 적용되지 않아 한글이 음절마다 끊긴다.
 */
declare class AppLocaleModule extends NativeModule {
  setApplicationLanguageAsync(languageTag: string): Promise<void>;
}

/** Android 전용 모듈이라 iOS와 모듈을 넣기 전 빌드에서는 `null`(호출하지 않음). */
const native = requireOptionalNativeModule<AppLocaleModule>('AppLocale');

/** 네이티브 UI(Compose 텍스트, 날짜 선택기)의 로캘을 앱 언어와 같게 한다. 실패해도 화면 문구는 i18n이 그리므로 무시한다. */
export function syncNativeLocale(language: string) {
  native?.setApplicationLanguageAsync(language).catch(() => undefined);
}
