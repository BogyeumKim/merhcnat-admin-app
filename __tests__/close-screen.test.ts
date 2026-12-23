// 화면 닫기: 뒤로 갈 화면이 없으면 부르지 않고(GO_BACK 오류), 연타는 한 번만 닫는다.
import { router } from 'expo-router';

import { closeScreen } from '@/shared/lib/close-screen';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: jest.fn() } }));

test('뒤로 갈 화면이 있을 때만, 연타에도 한 번만 닫는다', () => {
  jest.useFakeTimers();
  jest.mocked(router.canGoBack).mockReturnValue(false);
  closeScreen();
  expect(router.back).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1000);
  jest.mocked(router.canGoBack).mockReturnValue(true);
  closeScreen();
  closeScreen();
  expect(router.back).toHaveBeenCalledTimes(1);
});
