// 웹 브리지·링크 보안. 브리지 `nav.openTab` 스키마(`parseWebMessage`) + 앱 경로 검사(`tabPathOf`), 푸시 탭 경로(`pushPathOf`): 올바른 메시지, 모르는 탭, 잘못된 경로.
// 토큰을 받는 출처 검사(`isWebOrigin`), 웹 문서 경로 검사(`isWebDocument`)와 외부 링크 허용 목록(`redirectSystemPath`), WebView 밖으로 여는 주소(`isExternalLink`)의 공격 입력 표.
// URL은 jest-expo가 설치하는 앱 런타임 구현(expo winter)으로 해석한다.
import { redirectSystemPath } from '@/core/navigation/native-intent';
import { mockDevScenarioOf } from '@/features/auth/session/model/dev-scenario';
import { pushPathOf, tabPathOf } from '@/features/web-tabs/model/web-paths';
import { parseWebMessage } from '@/shared/ui/web-screen/bridge-messages';
import { isExternalLink } from '@/shared/ui/web-screen/external-link';
import { isWebDocument, isWebOrigin, webUrl } from '@/shared/ui/web-screen/web-origin';

/** 웹 경로 공격 입력(브리지 `nav.openTab`과 푸시 `data.path`가 같이 쓴다). */
const BAD_PATHS = ['https://evil.test/menu', '//evil.test/menu', '/menu/../transactions', '/menu/%2e%2e/x', '/menu#x', '/menu/a b', 'javascript:alert(1)'];

const openTab = (payload: unknown) => JSON.stringify({ type: 'nav.openTab', version: 1, payload });

test('nav.openTab: 스키마와 앱 경로 검사', () => {
  // 올바른 메시지: 스키마 통과, 경로가 그 탭 아래.
  const valid = parseWebMessage(openTab({ tab: 'settlement', path: '/settlement/history?month=2026-12' }));
  expect(valid?.type).toBe('nav.openTab');
  expect(valid?.type === 'nav.openTab' && tabPathOf(valid.payload.tab, valid.payload.path)).toBe('/settlement/history?month=2026-12');

  // 모르는 탭·형식이 틀린 메시지는 스키마가 버린다.
  expect(parseWebMessage(openTab({ tab: 'home', path: '/home' }))).toBeNull();
  expect(parseWebMessage(openTab({ tab: 'menu' }))).toBeNull();
  expect(parseWebMessage(JSON.stringify({ type: 'nav.openTab', version: 2, payload: { tab: 'menu', path: '/menu' } }))).toBeNull();
  expect(parseWebMessage(openTab({ tab: 'menu', path: `/menu/${'a'.repeat(600)}` }))).toBeNull();

  // 잘못된 경로: 스키마는 통과해도 앱 경로 검사가 버린다.
  expect(BAD_PATHS.filter((path) => tabPathOf('menu', path) !== null)).toEqual([]);
  // 다른 탭의 경로.
  expect(tabPathOf('menu', '/transactions/history')).toBeNull();
});

// 푸시 `data`(2026-12-20 서버 계약 `{ notificationId?, path? }`): 웹 경로 검사 + 푸시 허용 목록(알림함·공지)만 통과.
test('푸시 탭 경로: pushPathOf', () => {
  // 허용: 알림함, 공지 목록, 공지 상세(알림 id는 형식만 검사).
  expect(pushPathOf({ path: '/menu/notifications', notificationId: '1024' })).toBe('/menu/notifications');
  expect(pushPathOf({ path: '/menu/notices' })).toBe('/menu/notices');
  expect(pushPathOf({ path: '/menu/notices/notice-12', notificationId: 'n_7-a' })).toBe('/menu/notices/notice-12');

  // 웹 경로 검사는 통과하지만 푸시 허용 목록 밖(다른 탭·다른 메뉴·쿼리·공지 하위 경로·알림 항목 경로).
  const outside = ['/transactions/history/TX1', '/settlement', '/menu', '/menu/faq', '/menu/notifications?x=1', '/menu/notices/1/2', '/menu/notices/', '/menu/notifications/1'];
  expect(outside.filter((path) => pushPathOf({ path }) !== null)).toEqual([]);
  // 앱 네이티브 경로는 웹 경로가 아니다(딥링크 허용 목록의 `/settings` 등).
  expect(pushPathOf({ path: '/settings' })).toBeNull();
  expect(pushPathOf({ path: 'settings' })).toBeNull();

  // 외부 URL·`javascript:`·경로 탈출(`..`, `%2e%2e`)·`#`·공백(브리지 공격 입력 표).
  expect(BAD_PATHS.filter((path) => pushPathOf({ path }) !== null)).toEqual([]);
  expect(pushPathOf({ path: '/menu/notices/%2e%2e' })).toBeNull();
  expect(pushPathOf({ path: '/menu/notices/..' })).toBeNull();

  // 경로 없음·문자열 아님·data 자체가 이상함.
  expect(pushPathOf({})).toBeNull();
  expect(pushPathOf({ notificationId: '1' })).toBeNull();
  expect(pushPathOf({ path: 42 })).toBeNull();
  expect(pushPathOf({ path: ['/menu/notices'] })).toBeNull();
  expect(pushPathOf(null)).toBeNull();
  expect(pushPathOf('/menu/notices')).toBeNull();

  // 잘못된 notificationId는 payload 전체를 믿지 않는다.
  expect(pushPathOf({ path: '/menu/notifications', notificationId: '../1' })).toBeNull();
  expect(pushPathOf({ path: '/menu/notifications', notificationId: 7 })).toBeNull();
  expect(pushPathOf({ path: '/menu/notifications', notificationId: '' })).toBeNull();
});

// mock 계정 → 웹 dev 시나리오: mock 모드에서만, 모르는 계정은 없음.
test('mock 계정 → 웹 dev 시나리오', () => {
  expect(mockDevScenarioOf('merchant', true)).toBe('keyin');
  expect(mockDevScenarioOf('totp', true)).toBe('group');
  expect(mockDevScenarioOf('merchant', false)).toBeUndefined();
  expect(mockDevScenarioOf('other', true)).toBeUndefined();
  expect(mockDevScenarioOf(null, true)).toBeUndefined();
});

// 웹 출처(`https://web.example.test`, jest.setup). 토큰·브리지 메시지를 받는 문서인지 정한다.
// 표의 결과는 이전 문자열 비교(정규식) 구현과 같다(2026-12-07, 표준 `URL.origin`으로 바꾸기 전에 기록).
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
  expect(ACCEPTED_ORIGINS.filter((url) => !isWebOrigin(url))).toEqual([]);
  expect(REJECTED_ORIGINS.filter((url) => isWebOrigin(url))).toEqual([]);
  expect(isWebOrigin(undefined)).toBe(false);
});

// 웹 문서(출처 + 기준 경로 `/web`, jest.setup). 같은 출처가 `/api`도 서빙하므로 WebView 이동·메시지·토큰 전송은 경로까지 본다.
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
  expect(ACCEPTED_DOCUMENTS.filter((url) => !isWebDocument(url))).toEqual([]);
  expect(REJECTED_DOCUMENTS.filter((url) => isWebDocument(url))).toEqual([]);
  expect(isWebDocument(undefined)).toBe(false);
  // 앱이 여는 첫 주소는 언제나 웹 문서다(Android는 첫 주소에 `onShouldStartLoadWithRequest`를 부르지 않는다).
  expect((['/transactions', '/settlement/history', '/menu/faq?x=1'] as const).filter((path) => !isWebDocument(webUrl(path, { theme: 'dark' })))).toEqual([]);
});

// WebView 밖으로 여는 주소(`web-screen.tsx`): 전화번호와 카카오톡 채널뿐. 나머지는 모두 열지 않는다.
const EXTERNAL_LINKS = [
  'tel:15880000',
  'tel:+82215880000',
  'https://pf.kakao.com/_dummyId',
  'https://pf.kakao.com/_dummyId/chat',
  'https://pf.kakao.com/_dummyId/friend',
];
const NOT_EXTERNAL_LINKS = [
  'https://example.com/',
  'https://example.com/?t=dummy',
  'https://pf.kakao.com/', // 채널 없음
  'https://pf.kakao.com/dummyId',
  'http://pf.kakao.com/_dummyId',
  'https://pf.kakao.com.evil.test/_dummyId', // 비슷한 호스트
  'https://evil-pf.kakao.com/_dummyId',
  'https://pf-kakao.com/_dummyId',
  'https://pfxkakao.com/_dummyId',
  'https://kakao.com/_dummyId',
  'https://pf.kakao.com./_dummyId', // 끝 점
  'https://pf.kakao.com:443/_dummyId',
  'https://dummy@pf.kakao.com/_dummyId', // 사용자 정보
  'https://pf.kakao.com@evil.test/_dummyId',
  'https://pf.kakao.com\\@evil.test/_dummyId',
  'https://pf.kakao.com/_dummyId?t=dummy', // 쿼리·해시
  'https://pf.kakao.com/_dummyId?',
  'https://pf.kakao.com/_dummyId#dummy',
  'https://pf.kakao.com/_dummyId/chat?t=dummy',
  'https://pf.kakao.com/_dummyId/chat#dummy',
  'https://pf.kakao.com/_dummy%49d', // 인코딩
  'https://pf.kakao.com/%5FdummyId',
  'https://pf.kakao.com/_dummyId%2Fchat',
  'https://pf.kakao.com/_dummyId/', // 정해진 모양 밖의 경로
  'https://pf.kakao.com/_dummyId/dummy',
  'https://pf.kakao.com/_dummyId/chat/dummy',
  'https://pf.kakao.com/_dummyId/../_other',
  'https://pf.kakao.com//_dummyId',
  'https://pf.kakao.com/_dummy.Id-x',
  `https://pf.kakao.com/_${'a'.repeat(13)}`, // 채널 ID보다 긴 값
  'HTTPS://PF.KAKAO.COM/_dummyId', // 대문자(WebView는 정규화한 주소를 준다)
  'https://pf.kakao.com/_dummyId/CHAT',
  ' https://pf.kakao.com/_dummyId',
  'https://pf.kakao.com/_dummyId\n',
  'tel:',
  'tel:12',
  `tel:${'1'.repeat(16)}`,
  'tel:dummy',
  'tel:1588-0000',
  'tel:15880000,123',
  'tel:15880000;ext=1',
  'tel:15880000?t=dummy',
  'tel:*%2306%23',
  'tel://15880000',
  'TEL:15880000',
  'tel:15880000\n',
  'telprompt:15880000',
  'sms:15880000',
  'mailto:a@example.test',
  'intent://pf.kakao.com/_dummyId#Intent;scheme=https;end',
  'intent:15880000#Intent;scheme=tel;end',
  'kakaotalk://inappbrowser?url=dummy',
  'korpaymerchantadmin://settings',
  'data:text/html,https://pf.kakao.com/_dummyId',
  'javascript:alert(1)',
  'file:///_dummyId',
  'blob:https://web.example.test/dummy',
  'about:blank',
  'https://web.example.test/api/x', // 같은 출처의 웹 밖 경로
  '',
];
test('isExternalLink: 밖으로 여는 주소', () => {
  expect(EXTERNAL_LINKS.filter((url) => !isExternalLink(url))).toEqual([]);
  expect(NOT_EXTERNAL_LINKS.filter((url) => isExternalLink(url))).toEqual([]);
  // 열지 않는 주소는 WebView 안에서도 문서로 허용되지 않는다.
  expect([...EXTERNAL_LINKS, ...NOT_EXTERNAL_LINKS].filter((url) => isWebDocument(url))).toEqual([]);
});

// 첫 주소: 경로의 쿼리 뒤에 `query`를 붙인다.
test('webUrl', () => {
  expect(webUrl('/transactions', { theme: 'dark', lang: 'ko' })).toBe('https://web.example.test/web/transactions?theme=dark&lang=ko');
  expect(webUrl('/transactions/history?period=today', { lang: 'en' })).toBe('https://web.example.test/web/transactions/history?period=today&lang=en');
  expect(webUrl('/menu')).toBe('https://web.example.test/web/menu');
  expect(webUrl('/menu', {})).toBe('https://web.example.test/web/menu');
  expect(webUrl('/menu', { 'a&b': 'c=d' })).toBe('https://web.example.test/web/menu?a%26b=c%3Dd');
});

// 외부 링크 허용 목록(릴리스 빌드, 실행 중 링크: 막히면 `null`). 결과는 이전과 같다(문자열 해석 유지, `native-intent.ts` 주석).
const LINKS: Record<string, string | null> = {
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
  expect(Object.entries(LINKS).filter(([link, expected]) => redirectSystemPath({ path: link, initial: false, signedIn: true }) !== expected)).toEqual([]);
  expect(redirectSystemPath({ path: 'korpaymerchantadmin://verify', initial: true, signedIn: true })).toBe('/');
});

// 로그인 전 링크는 이동하지 않는다: 가드 화면 push가 로그인 화면으로 바뀌어 차단 화면 위에 올라왔다(보안 점검 L1).
test('redirectSystemPath: 로그인 전에는 허용 목록 링크도 이동하지 않음', () => {
  const links = Object.keys(LINKS);
  expect(links.filter((link) => redirectSystemPath({ path: link, initial: false, signedIn: false }) !== null)).toEqual([]);
  expect(links.filter((link) => redirectSystemPath({ path: link, initial: true, signedIn: false }) !== '/')).toEqual([]);
});

// 웹 오류 보고: 코드 허용 목록, 웹 버전 형식, API 상태·코드는 `API_ERROR`에서만. 모르는 키는 버린다.
test('error.report 스키마', () => {
  const report = (payload: unknown) => parseWebMessage(JSON.stringify({ type: 'error.report', version: 1, payload }));
  for (const code of ['RENDER_ERROR', 'UNHANDLED_ERROR', 'UNHANDLED_REJECTION', 'CHUNK_LOAD_ERROR']) {
    expect(report({ code, webVersion: '1.2.0+abc' })?.payload).toEqual({ code, webVersion: '1.2.0+abc' });
  }
  const api = { code: 'API_ERROR', webVersion: '12a7cdb', apiStatus: 503, apiCode: 'INTERNAL_ERROR' };
  expect(report(api)?.payload).toEqual(api);
  expect(report({ code: 'API_ERROR', webVersion: '12a7cdb' })?.payload).toEqual({ code: 'API_ERROR', webVersion: '12a7cdb' });

  expect(report({ code: 'SOMETHING_NEW', webVersion: '1' })).toBeNull();
  expect(report({ code: 'RENDER_ERROR', webVersion: 'v 1' })).toBeNull();
  expect(report({ code: 'RENDER_ERROR', webVersion: 'a'.repeat(65) })).toBeNull();
  expect(report({ code: 'RENDER_ERROR' })).toBeNull();
  expect(report({ ...api, apiStatus: 99 })).toBeNull();
  expect(report({ ...api, apiStatus: 600 })).toBeNull();
  expect(report({ ...api, apiStatus: 500.5 })).toBeNull();
  expect(report({ ...api, apiCode: 'internal_error' })).toBeNull();
  expect(report({ code: 'RENDER_ERROR', webVersion: '1', apiStatus: 500 })).toBeNull();

  expect(report({ code: 'RENDER_ERROR', webVersion: '1', path: '/menu', message: 'x', stack: 'y' })?.payload).toEqual({
    code: 'RENDER_ERROR',
    webVersion: '1',
  });
});
