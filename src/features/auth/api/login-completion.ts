import { saveDeviceSecret } from '../model/device-secret';
import {
  MESSAGE_LOGIN_TYPE,
  type Authenticated,
  type ServerLoginSuccess,
  type ServerPasswordChangeRequired,
  type TempPasswordApiResult,
} from '../model/schemas';

/**
 * 로그인 완료 본문(`step: SUCCESS`) 공통 처리: 로그인·코드 검증·임시비밀번호 변경·생체 로그인이 같은 본문을 받는다.
 * 기기 비밀키를 먼저 저장하고(다음 로그인부터 OTP 생략에 필요) 그다음 토큰을 적용한다.
 */
export async function completeLogin(data: ServerLoginSuccess, adoptIssuedToken: (token: string) => void): Promise<Authenticated> {
  if (data.deviceSecret) await saveDeviceSecret(data.deviceSecret);
  adoptIssuedToken(data.accessToken);
  return {
    status: 'AUTHENTICATED',
    userType: data.userType,
    userId: data.userId,
    biometric: { eligible: data.loginType === MESSAGE_LOGIN_TYPE, enrolled: data.biometricEnrolled ?? false },
  };
}

export const toTempPasswordRequired = ({ challengeToken, reason, userId }: ServerPasswordChangeRequired): TempPasswordApiResult => ({
  status: 'TEMP_PASSWORD_REQUIRED',
  challengeToken,
  reason,
  userId,
});
