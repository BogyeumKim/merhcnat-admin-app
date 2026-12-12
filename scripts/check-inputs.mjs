// 입력 정리 자체 검사(`node:test`). 실행: `npm run check:inputs`.
// 인증번호: 서버는 정리하지 않고 형식이 틀려도 시도 횟수에 세므로 앱이 ASCII 숫자 6자리로 보낸다.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './test-setup.mjs';

const { CODE_LENGTH, OTP_INPUT_MAX_LENGTH, normalizeOtpCode } = await import('../src/features/auth/shared/model/otp-code.ts');

test('붙여넣은 인증번호의 공백·하이픈·전각 숫자', () => {
  for (const pasted of ['123456', '123 456', '123-456', ' 123456 ', ' 123 - 456 ', '１２３４５６', '１２３ ４５６']) {
    assert.equal(normalizeOtpCode(pasted), '123456', pasted);
  }
  assert.equal(normalizeOtpCode('1234567'), '123456');
  assert.equal(normalizeOtpCode('12a3'), '123');
  assert.equal(normalizeOtpCode(''), '');
});

test('입력란 상한이 정리 전 붙여넣기를 자르지 않는다', () => {
  for (const pasted of ['123 456', '123-456', ' 123 456 ', '1 2 3 4 5 6']) {
    assert.ok(pasted.length <= OTP_INPUT_MAX_LENGTH, pasted);
    assert.equal(normalizeOtpCode(pasted.slice(0, OTP_INPUT_MAX_LENGTH)).length, CODE_LENGTH, pasted);
  }
});
