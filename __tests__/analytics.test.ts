// 사용 분석: 화면 이름에 동적 값·그룹이 들어가지 않는지, 서버 `analyticsId`가 형식이 틀리면 버려지고 로그인 응답은 통과하는지,
// 계정 구분값(`account-key`)이 해시 계산 중에는 `pending`이고 그사이 로그아웃하면 늦은 결과를 버리는지 확인한다.
import { clearAccountKey, getAccountKey, isAccountKeyPending, setAccountKey } from '@/features/auth/session/model/account-key';
import { serverLoginSuccessSchema, serverPasswordChangedSchema } from '@/features/auth/shared/model/schemas';
import { toScreenName } from '@/shared/observability/screen-name';

// 아이디 해시(`accountHashOf`, 네이티브 expo-crypto)를 테스트가 끝내는 시점을 정할 수 있는 promise로 바꾼다.
const mockAccountHashOf = jest.fn<Promise<string | null>, [string | null]>();
jest.mock('@/features/auth/biometric/model/biometric-markers', () => ({
  accountHashOf: (id: string | null) => mockAccountHashOf(id),
}));

test('라우트 세그먼트에서 그룹·동적 세그먼트·index를 뺀다', () => {
  expect(toScreenName([])).toBe('home');
  expect(toScreenName(['(tabs)'])).toBe('home');
  expect(toScreenName(['(tabs)', 'index'])).toBe('home');
  expect(toScreenName(['(tabs)', 'transactions'])).toBe('transactions');
  expect(toScreenName(['feature', '[id]'])).toBe('feature');
  expect(toScreenName(['settings', 'index'])).toBe('settings');
  expect(toScreenName(['settings', 'biometric'])).toBe('settings/biometric');
  expect(toScreenName(['sign-in'])).toBe('sign-in');
});

const success = { step: 'SUCCESS', userType: 1, accessToken: 'dummy-token' };
const uuid = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';

test('analyticsId: UUID만 받고, 없거나 틀려도 로그인 응답은 통과한다', () => {
  expect(serverLoginSuccessSchema.parse({ ...success, analyticsId: uuid }).analyticsId).toBe(uuid);
  for (const bad of [undefined, null, '', 'merchant-0001', 123]) {
    const parsed = serverLoginSuccessSchema.safeParse({ ...success, analyticsId: bad });
    expect([bad, parsed.success, parsed.data?.analyticsId]).toEqual([bad, true, undefined]);
  }
  expect(serverPasswordChangedSchema.parse({ accessToken: 'dummy-token', analyticsId: uuid }).analyticsId).toBe(uuid);
  expect(serverPasswordChangedSchema.parse({ accessToken: 'dummy-token', analyticsId: 'x' }).analyticsId).toBeUndefined();
});

/** 해시 요청을 붙잡아 두고 테스트가 `resolve`로 끝낸다. */
function holdHash() {
  const held: { resolve: (hash: string | null) => void } = { resolve: () => undefined };
  mockAccountHashOf.mockImplementation(() => new Promise((resolve) => (held.resolve = resolve)));
  return held;
}

test('account-key: analyticsId가 있으면 바로 정해진다', () => {
  holdHash();
  setAccountKey(uuid, 'merchant-0001');
  expect(isAccountKeyPending()).toBe(false);
  expect(getAccountKey()).toBe(uuid);
  clearAccountKey();
});

test('account-key: 해시가 끝날 때까지 pending(공지 팝업이 기다림), 끝나면 해시', async () => {
  const held = holdHash();
  setAccountKey(undefined, 'merchant-0001');
  expect(isAccountKeyPending()).toBe(true);
  expect(getAccountKey()).toBeNull();
  held.resolve('hash-a');
  await Promise.resolve();
  expect(isAccountKeyPending()).toBe(false);
  expect(getAccountKey()).toBe('hash-a');
  clearAccountKey();
});

test('account-key: 해시 계산 중 로그아웃하면 늦게 온 결과를 버린다', async () => {
  const held = holdHash();
  setAccountKey(undefined, 'merchant-0001');
  clearAccountKey();
  held.resolve('hash-late');
  await Promise.resolve();
  expect(isAccountKeyPending()).toBe(false);
  expect(getAccountKey()).toBeNull();
});

test('account-key: 다른 로그인이 오면 이전 해시를 버린다', async () => {
  const first = holdHash();
  setAccountKey(undefined, 'merchant-0001');
  setAccountKey(uuid, 'merchant-0002');
  first.resolve('hash-old');
  await Promise.resolve();
  expect(getAccountKey()).toBe(uuid);
  clearAccountKey();
});

test('account-key: analyticsId도 아이디도 없으면 null(기록하지 않음)로 정해진다', async () => {
  const held = holdHash();
  setAccountKey(undefined, null);
  held.resolve(null);
  await Promise.resolve();
  expect(isAccountKeyPending()).toBe(false);
  expect(getAccountKey()).toBeNull();
});
