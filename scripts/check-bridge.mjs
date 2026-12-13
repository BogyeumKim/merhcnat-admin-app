// 브리지 `nav.openTab` 자체 검사(`node:test`). 실행: `npm run check:bridge` (Node 23.6+ 타입 제거로 .ts를 바로 불러온다).
// 스키마(`parseWebMessage`) + 앱 경로 검사(`tabPathOf`): 올바른 메시지, 모르는 탭, 잘못된 경로.
// 토큰을 받는 출처 검사(`isWebOrigin`), 웹 문서 경로 검사(`isWebDocument`)와 외부 링크 허용 목록(`redirectSystemPath`)의 공격 입력 표.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './test-setup.mjs';

const { parseWebMessage } = await import('../src/shared/ui/web-screen/bridge-messages.ts');
const { tabPathOf } = await import('../src/features/web-tabs/model/web-paths.ts');

const openTab = (payload) => JSON.stringify({ type: 'nav.openTab', version: 1, payload });

test('nav.openTab: 스키마와 앱 경로 검사', () => {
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
});

// mock 계정 → 웹 dev 시나리오: mock 모드에서만, 모르는 계정은 없음.
const { mockDevScenarioOf } = await import('../src/features/auth/session/model/dev-scenario.ts');
test('mock 계정 → 웹 dev 시나리오', () => {
  assert.equal(mockDevScenarioOf('merchant', true), 'keyin');
  assert.equal(mockDevScenarioOf('totp', true), 'group');
  assert.equal(mockDevScenarioOf('merchant', false), undefined);
  assert.equal(mockDevScenarioOf('other', true), undefined);
  assert.equal(mockDevScenarioOf(null, true), undefined);
});

// 웹 출처(`https://web.example.test`, test-setup). 토큰·브리지 메시지를 받는 문서인지 정한다.
// 표의 결과는 이전 문자열 비교(정규식) 구현과 같다(2026-12-07, 표준 `URL.origin`으로 바꾸기 전에 기록).
const { isWebDocument, isWebOrigin, originOf, webUrl } = await import('../src/shared/ui/web-screen/web-origin.ts');
const ACCEPTED_ORIGINS = [
  'https://web.example.test',
  'https://web.example.test/',
  'https://web.example.test/transactions?x=1#h',
  'HTTPS://WEB.Example.TEST/x',
  'https://web.example.test/\n',
];
const REJECTED_ORIGINS = [
  'https://web.example.test:443/', // 기본 포트를 적은 주소(같은 출처지만 이전에도 거부)
  'https://web.example.test:8443/',
  'http://web.example.test/',
  'https://web.example.test@evil.test/', // 사용자 정보
  'https://evil.test@web.example.test/',
  'https://web.example.test:@evil.test/',
  'https://web.example.test.evil.test/',
  'https://web.example.test./', // 끝 점
  'https://web.example.test\\@evil.test/', // 역슬래시
  'https:\\\\web.example.test/',
  'https:\\\\evil.test/',
  'https:/web.example.test/',
  'https:web.example.test',
  ' https://web.example.test/', // 앞 공백·줄바꿈
  '\nhttps://web.example.test/',
  '\thttps://web.example.test/',
  'https://web.example.te\nst/',
  'https://web.example.test%2F@evil.test/', // 인코딩된 %2F
  'https://web.example.test%2Fpath',
  'https://web%2Eexample.test/',
  'https://xn--wb-9ia.example.test/', // IDN·punycode, 전각 문자
  'https://wéb.example.test/',
  'https://ｗeb.example.test/',
  'javascript:alert(1)',
  'javascript://web.example.test/%0aalert(1)',
  'data:text/html,<b>x</b>',
  'about:blank',
  'web.example.test/x', // 스킴 없음
  '//web.example.test/x',
  '',
  'intent://web.example.test#Intent;scheme=https;end',
];
test('isWebOrigin: 공격 입력 표', () => {
  for (const url of ACCEPTED_ORIGINS) assert.equal(isWebOrigin(url), true, JSON.stringify(url));
  for (const url of REJECTED_ORIGINS) assert.equal(isWebOrigin(url), false, JSON.stringify(url));
  assert.equal(isWebOrigin(undefined), false);
});

// 웹 문서(출처 + 기준 경로 `/web`, test-setup). 같은 출처가 `/api`도 서빙하므로 WebView 이동·메시지·토큰 전송은 경로까지 본다.
const ACCEPTED_DOCUMENTS = [
  'https://web.example.test/web',
  'https://web.example.test/web/',
  'https://web.example.test/web?theme=dark',
  'https://web.example.test/web/transactions/history?period=today#x',
  'https://web.example.test/web/menu/../settlement', // 정규화해도 /web 아래
  'https://web.example.test/web//menu', // 이중 슬래시: 서버가 합쳐도 /web 아래
  'https://web.example.test/web/menu%20x',
];
const REJECTED_DOCUMENTS = [
  'https://web.example.test/', // 출처만
  'https://web.example.test/webx',
  'https://web.example.test/web-admin/x',
  'https://web.example.test/web/../api/x',
  'https://web.example.test/web/%2e%2e/api/x',
  'https://web.example.test/web/%2E%2E/api/x',
  'https://web.example.test/web/.%2e/api/x',
  'https://web.example.test/web%2F..%2Fapi',
  'https://web.example.test/web/..%2Fapi/x', // 서버가 %2F를 풀면 /api
  'https://web.example.test/web/..%2fapi/x',
  'https://web.example.test/web/%2e%2e%5Capi/x', // %5C = 역슬래시
  'https://web.example.test/web/a%2F..%2F..%2Fapi',
  'https://web.example.test/web/%E0%A4%A', // 풀 수 없는 인코딩
  'https://web.example.test/api/web/x',
  'https://web.example.test/api/auth',
  'https://web.example.test/WEB/transactions', // 대문자
  'https://web.example.test/Web',
  'https://web.example.test//web/x', // 앞 이중 슬래시
  'https://web.example.test/./web/../api',
  'https://evil.test/web/x',
  'http://web.example.test/web/x',
  'https://web.example.test@evil.test/web/x',
  'about:blank',
  'data:text/html,/web/',
  'file:///web/index.html',
];
test('isWebDocument: 경로 공격 입력 표', () => {
  for (const url of ACCEPTED_DOCUMENTS) assert.equal(isWebDocument(url), true, JSON.stringify(url));
  for (const url of REJECTED_DOCUMENTS) assert.equal(isWebDocument(url), false, JSON.stringify(url));
  assert.equal(isWebDocument(undefined), false);
  // 앱이 여는 첫 주소는 언제나 웹 문서다(Android는 첫 주소에 `onShouldStartLoadWithRequest`를 부르지 않는다).
  for (const path of ['/transactions', '/settlement/history', '/menu/faq?x=1']) assert.equal(isWebDocument(webUrl(path, { theme: 'dark' })), true, path);
});

// 웹 밖의 https 링크만 OS 브라우저로 연다(`web-screen.tsx`). 표준 해석이 고쳐 주는 주소는 열지 않는다
// (이전 구현은 `:443`·사용자 정보·`%2F`·IDN 원문도 https로 보고 열었다: 더 엄격해진 차이).
test('originOf: 외부로 여는 https 링크', () => {
  for (const url of ['https://other.test/x', 'HTTPS://Other.test']) assert.ok(originOf(url)?.startsWith('https://'), url);
  for (const url of [
    'http://other.test/x',
    'mailto:a@example.test',
    'tel:0000',
    'javascript:alert(1)',
    'https://user@other.test/',
    'https://other.test:443/',
  ]) {
    assert.ok(!originOf(url)?.startsWith('https://'), url);
  }
});

// 첫 주소: 경로의 쿼리 뒤에 `query`를 붙인다.
test('webUrl', () => {
  assert.equal(webUrl('/transactions', { theme: 'dark', lang: 'ko' }), 'https://web.example.test/web/transactions?theme=dark&lang=ko');
  assert.equal(webUrl('/transactions/history?period=today', { lang: 'en' }), 'https://web.example.test/web/transactions/history?period=today&lang=en');
  assert.equal(webUrl('/menu'), 'https://web.example.test/web/menu');
  assert.equal(webUrl('/menu', {}), 'https://web.example.test/web/menu');
  assert.equal(webUrl('/menu', { 'a&b': 'c=d' }), 'https://web.example.test/web/menu?a%26b=c%3Dd');
});

// 외부 링크 허용 목록(릴리스 빌드, 실행 중 링크: 막히면 `null`). 결과는 이전과 같다(문자열 해석 유지, `native-intent.ts` 주석).
const { redirectSystemPath } = await import('../src/core/navigation/native-intent.ts');
const LINKS = {
  'korpaymerchantadmin://': '/',
  'korpaymerchantadmin://settings': '/settings',
  'korpaymerchantadmin:///settings': '/settings',
  'korpaymerchantadmin://settings/': '/settings',
  'korpaymerchantadmin://(tabs)/settings': '/settings',
  'korpaymerchantadmin://settings?x=1#y': '/settings',
  'KORPAYMERCHANTADMIN://settings': '/settings',
  'korpaymerchantadmin://%73ettings': '/settings',
  'https://korpay.example.test/settings': '/settings',
  'https://good@evil.test/settings': '/settings', // http(s)는 경로만 본다(앱 링크 없음, 열리는 것은 허용 목록 화면뿐)
  'HTTPS://EVIL.TEST/settings': '/settings',
  'https://evil.test:8443/menu': '/menu',
  'exp://127.0.0.1:8081/--/settings': '/settings',
  settings: '/settings', // expo-router가 넘기는 상대 경로
  '/settings': '/settings',
  '/(tabs)/menu': '/menu',
  'korpaymerchantadmin://account-locked': null,
  'korpaymerchantadmin://verify': null,
  'korpaymerchantadmin://maintenance': null,
  'korpaymerchantadmin://Settings': null,
  'korpaymerchantadmin://settings:443': null,
  'korpaymerchantadmin://good@settings': null,
  'korpaymerchantadmin://settings@account-locked': null,
  'https:\\\\evil.test\\settings': null,
  'korpaymerchantadmin://x/--/account-locked': null,
  'javascript:alert(1)': null,
  'data:text/html,settings': null,
  '/account-locked': null,
  ' korpaymerchantadmin://settings': null,
  '\nkorpaymerchantadmin://settings': null,
  'korpaymerchantadmin://set\ntings': null,
  'korpaymerchantadmin://settings%2Fx': null,
  'korpaymerchantadmin://settings%2F': null,
  'korpaymerchantadmin://account%2Dlocked': null,
  'korpaymerchantadmin://%E0%A4%A': null,
  'korpaymerchantadmin://feature%2Fx': null,
  'korpaymerchantadmin:settings': null,
  'korpaymerchantadmin://korpaymerchantadmin://verify': null,
  'korpaymerchantadmin://expo-development-client/?url=korpaymerchantadmin%3A%2F%2Fverify': null,
  'korpaymerchantadmin://settings?__expo_url=korpaymerchantadmin%3A%2F%2Fverify': null,
};
test('redirectSystemPath: 링크 표(로그인 후)', () => {
  for (const [link, expected] of Object.entries(LINKS)) {
    assert.equal(redirectSystemPath({ path: link, initial: false, signedIn: true }), expected, JSON.stringify(link));
  }
  assert.equal(redirectSystemPath({ path: 'korpaymerchantadmin://verify', initial: true, signedIn: true }), '/');
});

// 로그인 전 링크는 이동하지 않는다: 가드 화면 push가 로그인 화면으로 바뀌어 차단 화면 위에 올라왔다(보안 점검 L1).
test('redirectSystemPath: 로그인 전에는 허용 목록 링크도 이동하지 않음', () => {
  for (const link of Object.keys(LINKS)) {
    assert.equal(redirectSystemPath({ path: link, initial: false, signedIn: false }), null, JSON.stringify(link));
    assert.equal(redirectSystemPath({ path: link, initial: true, signedIn: false }), '/', JSON.stringify(link));
  }
});
