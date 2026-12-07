import { getCurrentLanguage, type Language } from './config';

/** `Intl` 로캘 태그. 앱 언어 하나에 하나(지역까지 고정해 기기 지역 설정과 무관하게 같은 형식). */
const LOCALES: Record<Language, string> = { ko: 'ko-KR', en: 'en-US' };

/**
 * `Intl` 포맷터 생성은 비싸므로 언어별로 한 번만 만든다(행마다 금액을 포맷한다). 언어를 바꾸면 새 언어의 포맷터를 쓴다.
 * 언어를 넘기지 않으면 현재 앱 언어. 화면 훅이 언어를 구독해 넘기면 언어가 바뀔 때 다시 포맷된다.
 */
export function perLanguage<T>(create: (locale: string) => T): (language?: Language) => T {
  const cache = new Map<Language, T>();
  return (language = getCurrentLanguage()) => {
    let formatter = cache.get(language);
    if (formatter === undefined) {
      formatter = create(LOCALES[language]);
      cache.set(language, formatter);
    }
    return formatter;
  };
}
