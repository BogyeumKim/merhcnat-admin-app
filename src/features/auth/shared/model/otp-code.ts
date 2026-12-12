// 인증번호 입력 정리. 순수 함수라 Node 검사(`npm run check:inputs`)가 바로 불러온다.

export const CODE_LENGTH = 6;

/**
 * 네이티브 입력란 글자 수 상한. 붙여넣은 "123 456"·"123-456"·앞뒤 공백이 정리 전에 잘리지 않게 코드 길이의 두 배를 둔다
 * (상한이 6이면 "123 456"이 "123 45"로 잘려 5자리가 된다). 정리 뒤 입력란에는 숫자만 다시 쓴다.
 */
export const OTP_INPUT_MAX_LENGTH = CODE_LENGTH * 2;

/**
 * 붙여넣기·자동 완성 값을 서버가 받는 ASCII 숫자 6자리로 정리한다. 서버는 정리하지 않고 틀린 형식도 시도 횟수(5회 잠금)에 센다.
 * 전각 숫자(０-９, 한글 자판·문자 앱 복사)는 ASCII로 바꾸고, 공백·하이픈 등 숫자 아닌 글자는 버린다.
 */
export const normalizeOtpCode = (text: string) =>
  text
    .replace(/[０-９]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0))
    .replace(/\D/g, '')
    .slice(0, CODE_LENGTH);
