// 입력 정리. 인증번호: 서버는 정리하지 않고 형식이 틀려도 시도 횟수에 세므로 앱이 ASCII 숫자 6자리로 보낸다.
import { CODE_LENGTH, normalizeOtpCode, OTP_INPUT_MAX_LENGTH } from '@/features/auth/shared/model/otp-code';

test('붙여넣은 인증번호의 공백·하이픈·전각 숫자', () => {
  const pasted = ['123456', '123 456', '123-456', ' 123456 ', ' 123 - 456 ', '１２３４５６', '１２３ ４５６'];
  expect(pasted.filter((code) => normalizeOtpCode(code) !== '123456')).toEqual([]);
  expect(normalizeOtpCode('1234567')).toBe('123456');
  expect(normalizeOtpCode('12a3')).toBe('123');
  expect(normalizeOtpCode('')).toBe('');
});

test('입력란 상한이 정리 전 붙여넣기를 자르지 않는다', () => {
  const pasted = ['123 456', '123-456', ' 123 456 ', '1 2 3 4 5 6'];
  expect(pasted.filter((code) => code.length > OTP_INPUT_MAX_LENGTH)).toEqual([]);
  expect(pasted.filter((code) => normalizeOtpCode(code.slice(0, OTP_INPUT_MAX_LENGTH)).length !== CODE_LENGTH)).toEqual([]);
});
