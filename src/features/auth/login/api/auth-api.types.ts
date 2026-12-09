import type { DeviceInfo } from '../../session/model/device-info';
import type { ChallengeMethod, LoginApiResult, SendCodeResult, VerifyApiResult } from '../../shared/model/schemas';

export type AuthApi = {
  /** 비밀번호는 여기서만 전송한다. 이후 코드 호출은 이 응답의 `challengeToken`을 사용한다. */
  login(input: { userId: string; password: string; device: DeviceInfo }): Promise<LoginApiResult>;
  /** `signal`: 흐름이 취소되면(시트 닫힘 등) 요청을 중단한다(`challenge-vault`). */
  sendCode(input: { challengeToken: string; channel: ChallengeMethod; signal?: AbortSignal }): Promise<SendCodeResult>;
  /** `signal`이 중단되면 응답이 와도 토큰을 적용하지 않는다(`apiTokenJson`). */
  verifyCode(input: { challengeToken: string; channel: ChallengeMethod; code: string; signal?: AbortSignal }): Promise<VerifyApiResult>;
  /** 사용자가 시작한 로그아웃의 서버 세션 삭제(멱등). 결과와 무관하게 로컬 로그아웃이 이어진다(`model/sign-out.ts`). */
  logout(input: { signal?: AbortSignal }): Promise<void>;
};
