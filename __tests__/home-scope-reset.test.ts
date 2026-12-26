// 홈에서 웹 화면을 열면 고른 가맹점 범위가 전체로 돌아간다. 웹 탭 사이 이동(`openWebTab`)은 지킨다(2026-12-27).
import { openWebTab, openWebTabFromHome, takePendingPath } from '@/features/web-tabs/model/open-web-tab';
import { getScope, selectScope } from '@/features/web-tabs/model/scope-store';
import { WEB_PATHS } from '@/features/web-tabs/model/web-paths';

jest.mock('expo-router', () => ({ router: { canDismiss: () => false, navigate: jest.fn() } }));
jest.mock('@/features/auth', () => ({ registerSignOutHandler: jest.fn() }));
jest.mock('@/shared/api/session-token', () => ({ getAccessToken: () => 'token', subscribeAccessToken: jest.fn() }));
jest.mock('@/shared/lib/navigation-lock', () => ({ navigateOnce: (run: () => void) => run() }));

test('고르지 않았으면 범위를 만들지 않는다', () => {
  openWebTabFromHome(WEB_PATHS.todaySales);
  expect(getScope()).toBeNull();
});

test('홈에서 열면 전체로 되돌리고, 웹 탭 이동은 고른 범위를 지킨다', () => {
  selectScope('mid:test1');
  openWebTab(WEB_PATHS.todaySales);
  expect(getScope()).toBe('mid:test1');

  openWebTabFromHome(WEB_PATHS.todaySales);
  expect(getScope()).toBe('all');
  expect(takePendingPath('transactions')).toBe(WEB_PATHS.todaySales);
});
