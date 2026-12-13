import {
  MESSAGE_LOGIN_TYPE,
  type Authenticated,
  type ServerLoginSuccess,
  type ServerPasswordChangeRequired,
  type TempPasswordApiResult,
} from '../../shared/model/schemas';
import { saveDeviceSecret } from '../model/device-secret';

/**
 * 로그인 완료 본문(`step: SUCCESS`) 공통 처리: 로그인·코드 검증·임시비밀번호 변경·생체 로그인이 같은 본문을 받는다.
 * 기기 비밀키가 오면(인증번호·생체 확인 성공마다 회전, 서버 2eb8a6c) 먼저 덮어쓰고 그다음 토큰을 적용한다:
 * 로그인 직후의 생체 등록·재등록이 새 값을 보내야 한다(이전 값이면 400 `DEVICE_NOT_FOUND`).
 */
export async function completeLogin(data: ServerLoginSuccess, adoptIssuedToken: (token: string) => void): Promise<Authenticated> {
  if (data.deviceSecret) await saveDeviceSecret(data.deviceSecret);
  adoptIssuedToken(data.accessToken);
  return {
    status: 'AUTHENTICATED',
    userType: data.userType,
    userId: data.userId,
    biometric: {
      eligible: data.loginType === MESSAGE_LOGIN_TYPE,
      enrolled: data.biometricEnrolled ?? false,
      keyId: data.biometricKeyId,
    },
    analyticsId: data.analyticsId,
  };
}

export const toTempPasswordRequired = ({ challengeToken, reason, userId }: ServerPasswordChangeRequired): TempPasswordApiResult => ({
  status: 'TEMP_PASSWORD_REQUIRED',
  challengeToken,
  reason,
  userId,
});
