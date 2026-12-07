// 브리지 `nav.openTab` 자체 검사. 실행: `npm run check:bridge` (Node 23.6+ 타입 제거로 .ts를 바로 불러온다).
// 스키마(`parseWebMessage`) + 앱 경로 검사(`tabPathOf`): 올바른 메시지, 모르는 탭, 잘못된 경로.
import assert from 'node:assert/strict';

const { parseWebMessage } = await import('../src/shared/ui/web-screen/bridge-messages.ts');
const { tabPathOf } = await import('../src/features/web-tabs/model/web-paths.ts');

const openTab = (payload) => JSON.stringify({ type: 'nav.openTab', version: 1, payload });

// 올바른 메시지: 스키마 통과, 경로가 그 탭 아래.
const valid = parseWebMessage(openTab({ tab: 'settlement', path: '/settlement/history?month=2026-12' }));
assert.equal(valid?.type, 'nav.openTab');
assert.equal(tabPathOf(valid.payload.tab, valid.payload.path), '/settlement/history?month=2026-12');

// 모르는 탭·형식이 틀린 메시지는 스키마가 버린다.
assert.equal(parseWebMessage(openTab({ tab: 'home', path: '/home' })), null);
assert.equal(parseWebMessage(openTab({ tab: 'menu' })), null);
assert.equal(parseWebMessage(JSON.stringify({ type: 'nav.openTab', version: 2, payload: { tab: 'menu', path: '/menu' } })), null);
assert.equal(parseWebMessage(openTab({ tab: 'menu', path: `/menu/${'a'.repeat(600)}` })), null);

// 잘못된 경로: 스키마는 통과해도 앱 경로 검사가 버린다.
for (const path of ['https://evil.test/menu', '//evil.test/menu', '/menu/../transactions', '/menu/%2e%2e/x', '/menu#x', '/menu/a b', 'javascript:alert(1)']) {
  assert.equal(tabPathOf('menu', path), null, path);
}
// 다른 탭의 경로.
assert.equal(tabPathOf('menu', '/transactions/history'), null);

// mock 계정 → 웹 dev 시나리오: mock 모드에서만, 모르는 계정은 없음.
const { mockDevScenarioOf } = await import('../src/features/auth/model/dev-scenario.ts');
assert.equal(mockDevScenarioOf('merchant', true), 'keyin');
assert.equal(mockDevScenarioOf('totp', true), 'group');
assert.equal(mockDevScenarioOf('merchant', false), undefined);
assert.equal(mockDevScenarioOf('other', true), undefined);
assert.equal(mockDevScenarioOf(null, true), undefined);

console.log('check:bridge ok');
