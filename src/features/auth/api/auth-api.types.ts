import type { DeviceInfo } from '../model/device-info';
import type { ChallengeMethod, LoginApiResult, SendCodeResult, VerifyApiResult } from '../model/schemas';

export type AuthApi = {
  /** 비밀번호는 여기서만 전송한다. 이후 코드 호출은 이 응답의 `challengeToken`을 사용한다. */
  login(input: { userId: string; password: string; device: DeviceInfo }): Promise<LoginApiResult>;
  /** `signal`: 흐름이 취소되면(시트 닫힘 등) 요청을 중단한다(`challenge-vault`). */
  sendCode(input: { challengeToken: string; channel: ChallengeMethod; signal?: AbortSignal }): Promise<SendCodeResult>;
  /** `signal`이 중단되면 응답이 와도 토큰을 적용하지 않는다(`apiTokenJson`). */
  verifyCode(input: { challengeToken: string; channel: ChallengeMethod; code: string; signal?: AbortSignal }): Promise<VerifyApiResult>;
};
