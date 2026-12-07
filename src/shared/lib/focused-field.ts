import { Keyboard, TextInput } from 'react-native';

/** 블러 완료(`onBlur`)를 기다리는 최대 시간. 이벤트가 오지 않아도 시트는 연다. */
const BLUR_TIMEOUT_MS = 300;

/** 블러를 요청하고 기다리는 중이면 그 완료 함수. */
let waiting: (() => void) | null = null;

/** `@expo/ui` 입력란이 실제로 블러됐다(`NativeFieldBase`의 `onBlur`). 블러 대기를 끝낸다. */
export function notifyFieldBlurred() {
  waiting?.();
}

/**
 * 포커스된 입력란의 포커스를 풀고(값은 유지) 실제로 풀릴 때까지 기다린다. 시트를 띄우기 전에 불러(`open-sheet.ts`),
 * 시트가 닫힐 때 OS가 그 입력란에 포커스·키보드를 되돌리지 않게 한다.
 * 블러는 `@expo/ui`(58.1, `keyboard/interop`)가 맡는다: `Keyboard.dismiss()`를 포커스된 호스팅 입력란의 `blur()`로 보내고
 * RN `TextInput.State`에 포커스를 기록한다. 라이브러리는 블러 완료를 알려주지 않아(비동기 호출의 Promise를 버림) 입력란의 `onBlur`로 안다.
 */
export function blurFocusedField(): Promise<void> {
  if (TextInput.State.currentlyFocusedInput() == null) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      waiting = null;
      resolve();
    };
    const timer = setTimeout(done, BLUR_TIMEOUT_MS);
    waiting = done;
    Keyboard.dismiss();
  });
}

/** 키보드가 완전히 내려가기(`keyboardDidHide`)를 기다리는 최대 시간. iOS 내림 애니메이션은 약 250ms. */
const KEYBOARD_HIDE_TIMEOUT_MS = 600;

/**
 * 화면을 떠나는 제출(로그인, 비밀번호 변경) 전에 부른다: 포커스된 입력란을 블러하고(`blurFocusedField`)
 * OS 키보드가 실제로 내려갈 때까지 기다린다. 입력란의 `onBlur`는 SwiftUI 포커스 상태일 뿐이라, 키보드가 아직 내려가는
 * 중에 화면이 바뀌면 다음 화면·시트 위에 닫히지 않는 키보드가 남을 수 있다(접힌 iPhone Duo 실측). 마지막 칸의 완료 키(Return)는
 * 제출하지 않고 키보드만 내린다: 완료 키 제출은 이 대기로도 키보드가 남았다(`.claude/rules/expo-ui.md`).
 * 키보드 표시 여부는 OS 키보드 알림을 따르는 RN `Keyboard`로 판단한다(입력란 레지스트리와 무관).
 */
export async function dismissKeyboard(): Promise<void> {
  await blurFocusedField();
  if (!Keyboard.isVisible()) return;
  Keyboard.dismiss();
  await new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      subscription.remove();
      resolve();
    };
    const subscription = Keyboard.addListener('keyboardDidHide', done);
    const timer = setTimeout(done, KEYBOARD_HIDE_TIMEOUT_MS);
  });
}
