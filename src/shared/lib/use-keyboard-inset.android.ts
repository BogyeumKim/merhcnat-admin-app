import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Android: 열린 키보드가 화면 아래에서 차지하는 높이(dp, 닫히면 0). WebView 컨테이너 아래 여백으로 써서 WebView가 키보드 위에서 끝나게 한다.
 *
 * 왜 필요한가: edge-to-edge(SDK 54+ 필수)에서는 `adjustResize`가 창을 줄이지 않아 WebView 높이가 그대로다.
 * 그러면 Chromium이 시각 뷰포트만 옮겨 입력란을 보이게 하고, 웹의 sticky 머리글은 화면 위로 밀려 가려진다.
 * 예전 `adjustResize`처럼 WebView를 키보드 위까지로 줄이면 웹의 sticky 머리글·하단 버튼이 제자리에 남는다.
 */
export function useKeyboardInset(): number {
  const { bottom } = useSafeAreaInsets();
  const [height, setHeight] = useState(() => Keyboard.metrics()?.height ?? 0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  // RN 키보드 높이는 시스템 내비게이션 바를 뺀 값이다(IME 인셋 - 내비게이션 인셋). 키보드는 그 바 위까지 덮으므로 다시 더한다.
  return height > 0 ? height + bottom : 0;
}
