/** `display`(34, 아주 굵게)는 화면의 대표 금액 하나, `figure`(20, 아주 굵게)는 작은 타일의 금액·홈 상단 이름. */
export type NativeTextVariant = 'display' | 'figure' | 'largeTitle' | 'title' | 'headline' | 'label' | 'fieldLabel' | 'body' | 'subhead' | 'caption';
export type NativeTextTone = 'default' | 'secondary' | 'danger' | 'onAction' | 'action' | 'success' | 'disabled';

export type NativeTextProps = {
  children: string;
  variant?: NativeTextVariant;
  tone?: NativeTextTone;
  center?: boolean;
  /** 길게 눌러 복사할 수 있다(사업자번호, 거래번호 등). iOS `textSelection(true)`. Android는 설치된 @expo/ui(58.2.0)에도 `SelectionContainer`가 없어 아직 무시된다. */
  selectable?: boolean;
  /** 숫자 폭을 고정해 금액/시각이 바뀌어도 열이 흔들리지 않는다. iOS `monospacedDigit()`. Android 기본 글꼴(Roboto)은 숫자가 이미 고정 폭이라 무시한다(`fontFeatureSettings` 미노출). */
  tabular?: boolean;
  /** 스크린 리더 역할. 생략하면 variant 기본값(`title`·`largeTitle`은 제목). iOS `isHeader` trait. Android는 @expo/ui 58.2.0 `semantics`에 heading이 없어 무시한다. */
  accessibilityRole?: 'header';
};
