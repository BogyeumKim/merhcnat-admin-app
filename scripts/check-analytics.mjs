// 사용 분석 자체 검사(`node:test`). 실행: `npm run check:analytics`.
// 화면 이름에 동적 값·그룹이 들어가지 않는지, 서버 `analyticsId`가 형식이 틀리면 버려지고 로그인 응답은 통과하는지 확인한다.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './test-setup.mjs';

const { toScreenName } = await import('../src/shared/observability/screen-name.ts');
const { serverLoginSuccessSchema, serverPasswordChangedSchema } = await import('../src/features/auth/shared/model/schemas.ts');

test('라우트 세그먼트에서 그룹·동적 세그먼트·index를 뺀다', () => {
  assert.equal(toScreenName([]), 'home');
  assert.equal(toScreenName(['(tabs)']), 'home');
  assert.equal(toScreenName(['(tabs)', 'index']), 'home');
  assert.equal(toScreenName(['(tabs)', 'transactions']), 'transactions');
  assert.equal(toScreenName(['feature', '[id]']), 'feature');
  assert.equal(toScreenName(['settings', 'index']), 'settings');
  assert.equal(toScreenName(['settings', 'biometric']), 'settings/biometric');
  assert.equal(toScreenName(['sign-in']), 'sign-in');
});

const success = { step: 'SUCCESS', userType: 1, accessToken: 'dummy-token' };
const uuid = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';

test('analyticsId: UUID만 받고, 없거나 틀려도 로그인 응답은 통과한다', () => {
  assert.equal(serverLoginSuccessSchema.parse({ ...success, analyticsId: uuid }).analyticsId, uuid);
  for (const bad of [undefined, null, '', 'merchant-0001', 123]) {
    const parsed = serverLoginSuccessSchema.safeParse({ ...success, analyticsId: bad });
    assert.equal(parsed.success, true, String(bad));
    assert.equal(parsed.data.analyticsId, undefined, String(bad));
  }
  assert.equal(serverPasswordChangedSchema.parse({ accessToken: 'dummy-token', analyticsId: uuid }).analyticsId, uuid);
  assert.equal(serverPasswordChangedSchema.parse({ accessToken: 'dummy-token', analyticsId: 'x' }).analyticsId, undefined);
});
