// USB·무선 디버깅 차단 판단(`isUsbDebuggingBlocked`): 릴리스만 막고 개발 빌드(`__DEV__`)는 막지 않는다.
// 네이티브 함수가 없거나(iOS·이전 빌드) 실패하면 막지 않는다.
import { isUsbDebuggingBlocked } from '@/features/app-status/model/device-security';

type FakeNative = { isUsbDebuggingEnabled?: () => boolean };

// 모듈은 불러올 때 네이티브 모듈을 한 번 잡으므로 같은 객체를 돌려주고, 시험마다 함수만 바꾼다.
jest.mock('expo', () => {
  const native = {};
  return { ...jest.requireActual('expo'), fakeNative: native, requireOptionalNativeModule: () => native };
});
const mockNative: FakeNative = jest.requireMock<{ fakeNative: FakeNative }>('expo').fakeNative;

function withDev(value: boolean, run: () => void) {
  Object.assign(globalThis, { __DEV__: value });
  try {
    run();
  } finally {
    Object.assign(globalThis, { __DEV__: false });
  }
}

test('릴리스: 디버깅이 켜져 있으면 막고, 꺼져 있으면 막지 않는다', () => {
  mockNative.isUsbDebuggingEnabled = () => true;
  expect(isUsbDebuggingBlocked()).toBe(true);
  mockNative.isUsbDebuggingEnabled = () => false;
  expect(isUsbDebuggingBlocked()).toBe(false);
});

test('개발 빌드: 켜져 있어도 막지 않는다', () => {
  mockNative.isUsbDebuggingEnabled = () => true;
  withDev(true, () => expect(isUsbDebuggingBlocked()).toBe(false));
});

test('함수 없음(iOS·이전 네이티브 빌드)·오류는 막지 않는다', () => {
  delete mockNative.isUsbDebuggingEnabled;
  expect(isUsbDebuggingBlocked()).toBe(false);
  mockNative.isUsbDebuggingEnabled = () => {
    throw new Error('native failed');
  };
  expect(isUsbDebuggingBlocked()).toBe(false);
});
