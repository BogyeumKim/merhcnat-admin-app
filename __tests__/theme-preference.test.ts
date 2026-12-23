import { Appearance } from 'react-native';

const mockGet = jest.fn();
const mockSet = jest.fn();
jest.mock('@/shared/lib/storage', () => ({
  STORAGE_KEYS: { themePreference: 'theme' },
  storage: { getString: mockGet, setString: mockSet },
}));

function load(saved: string | null) {
  mockGet.mockReturnValue(saved);
  let store!: typeof import('@/shared/model/theme-preference-store');
  jest.isolateModules(() => {
    store = require('@/shared/model/theme-preference-store');
  });
  return store;
}

const apply = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
beforeEach(() => jest.clearAllMocks());

test('저장된 화면 모드를 시작할 때 적용한다', () => {
  load('dark').applySavedTheme();
  expect(apply).toHaveBeenCalledWith('dark');
});

test.each([null, 'auto', '깨진 값'])('저장된 값이 %s이면 휴대폰 설정을 그대로 따른다', (saved) => {
  load(saved).applySavedTheme();
  expect(apply).not.toHaveBeenCalled();
});

test('고르면 바로 적용하고 저장한다', () => {
  load('dark').setThemePreference('auto');
  expect(apply).toHaveBeenCalledWith('auto');
  expect(mockSet).toHaveBeenCalledWith('theme', 'auto');
});
