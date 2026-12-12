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

/** 키보드가 내려가기 시작했다는 알림(`keyboardDidHide`)을 기다리는 최대 시간. */
const KEYBOARD_HIDE_TIMEOUT_MS = 600;

/**
 * 진행 중인 iOS 키보드 내림 애니메이션이 끝나는 시각. iOS는 `keyboardDidHide`를 애니메이션 끝이 아니라 `keyboardWillHide`
 * 직후(약 16ms, 애니메이션은 약 380ms)에 보낸다(iPhone Duo iOS 27 실측). 그래서 끝 시각은 `keyboardWillHide`의 `duration`으로 정한다.
 * Android는 `keyboardWillHide`를 보내지 않아 0으로 남는다(`keyboardDidHide`가 끝).
 */
let hideAnimationEndsAt = 0;
Keyboard.addListener('keyboardWillHide', (event) => {
  hideAnimationEndsAt = Date.now() + event.duration;
});

/**
 * 화면을 떠나는 제출(로그인, 비밀번호 변경) 전에 부른다: 포커스된 입력란을 블러하고(`blurFocusedField`)
 * OS 키보드가 화면에서 완전히 내려갈 때까지 기다린다. 내려가는 중에 입력란이 있는 화면이 바뀌면 다음 화면 위에
 * 닫히지 않는 키보드가 남는다(iPhone Duo 실측, 다른 탭에 다녀와야 사라짐). 비밀번호 칸 완료 키(Return)를 누르고 곧바로
 * [로그인]을 누르면 키보드는 이미 내려가는 중이라 블러할 칸도 없고 RN `Keyboard.isVisible()`도 거짓이지만,
 * 애니메이션은 아직 남아 있으므로 그 끝까지 기다린다(`hideAnimationEndsAt`).
 */
export async function dismissKeyboard(): Promise<void> {
  await blurFocusedField();
  if (Keyboard.isVisible()) {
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
  const remaining = hideAnimationEndsAt - Date.now();
  if (remaining > 0) await new Promise<void>((resolve) => setTimeout(resolve, remaining));
}
