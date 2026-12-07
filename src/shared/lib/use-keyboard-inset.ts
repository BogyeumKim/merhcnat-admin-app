/**
 * 화면 아래를 가리는 키보드 높이(WebView 컨테이너 아래 여백용).
 * iOS(이 기본 파일): 0. WKWebView 스크롤 뷰가 키보드만큼 스스로 인셋한다(UIKit 표준). Android는 `use-keyboard-inset.android.ts`.
 */
export function useKeyboardInset(): number {
  return 0;
}
