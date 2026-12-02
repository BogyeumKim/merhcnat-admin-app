import { z } from 'zod';

import { apiJson, apiTokenJson } from '@/shared/api/client';
import { env } from '@/shared/config/env';

import type { AuthApi } from './auth-api.types';
import { completeLogin, toTempPasswordRequired } from './login-completion';
import {
  serverLoginStepSchema,
  serverSendCodeSchema,
  serverVerifyStepSchema,
  type LoginApiResult,
  type VerifyApiResult,
} from '../model/schemas';

const loggedOutSchema = z.looseObject({ loggedOut: z.literal(true) });

/**
 * 계약: docs/backend-contract/app-migration-server-login.md. 성공은 200 + DTO 본문이고 **1차 HTTP status, 2차 본문 `step`으로
 * 분기한다**(SUCCESS · MFA_REQUIRED · PASSWORD_CHANGE_REQUIRED). 200이 아니거나 `step`별 스키마와 맞지 않으면 `INVALID_RESPONSE`.
 * - `POST /api/auth/login` `{ userId, password, device }`: `SUCCESS` + `accessToken` = 로그인 완료(등록된 기기, 메시지 코드 계정).
 *   `MFA_REQUIRED` = 비밀번호는 통과, 코드 필요(`channels`[{channel, destination}], `lastUsedChannel`, `challengeToken`,
 *   `deviceState`). 절대 로그인으로 취급하지 않는다.
 * - `POST /api/auth/otp/send` `{ challengeToken, channel: KAKAO|SMS|EMAIL }`: `{ expiresInSeconds, resendAfterSeconds, maskedDestination, remainingSends }`.
 * - `POST /api/auth/otp/verify` `{ challengeToken, channel, otp }`: `SUCCESS` + `accessToken` = 로그인 완료
 *   (서버가 여기서 기기를 등록하거나 교체한다). 토큰은 검증과 기기 비밀키 저장이 끝난 뒤 `adoptIssuedToken`으로 한 번 적용한다.
 * - `BIOMETRIC_REQUIRED`(잠정, 서버 계약 확정 대기): 비밀번호 통과 + 이 기기에 생체 키가 등록된 메시지 코드 계정. `challengeToken`, 생체 challenge,
 *   인증번호 수단을 준다. 앱은 생체 서명(`POST /api/auth/biometric/verify`, `biometric-api.ts`)으로 확인하고 실패·취소하면 같은 토큰으로 인증번호 단계로 간다.
 * - 임시비밀번호 계정은 위 두 호출 모두에서 `PASSWORD_CHANGE_REQUIRED` `{ userId, challengeToken, reason }`를 받는다.
 *   토큰이 없고 기기도 아직 등록되지 않았으며, `POST /api/auth/password/temp`로 변경을 마쳐야 로그인된다.
 * 실패(400, 401, 403 `UPDATE_REQUIRED`, 503, ...)는 클라이언트가 오류 envelope의 `code`와 `data` 부가 정보를 담은 `ApiError`로 던진다.
 */
const realAuthApi: AuthApi = {
  login: async ({ userId, password, device }): Promise<LoginApiResult> => {
    const { data, adoptIssuedToken } = await apiTokenJson('/api/auth/login', serverLoginStepSchema, {
      method: 'POST',
      body: { userId, password, device },
    });
    switch (data.step) {
      case 'SUCCESS':
        return completeLogin(data, adoptIssuedToken);
      case 'PASSWORD_CHANGE_REQUIRED':
        return toTempPasswordRequired(data);
      case 'BIOMETRIC_REQUIRED':
        // 생체 키가 등록된 메시지 코드 계정: 생체 서명으로 확인하고, 실패·취소하면 같은 challenge로 인증번호를 받는다.
        return {
          status: 'CHALLENGE_REQUIRED',
          loginType: 1,
          deviceState: data.deviceState ?? 'MATCH',
          methods: data.channels ?? [],
          recentMethod: data.lastUsedChannel,
          challengeToken: data.challengeToken,
          biometric: data.biometric,
        };
      case 'MFA_REQUIRED':
        // 빈 `channels`는 정상: 연락처가 없는 계정(인증 시트가 안내). TOTP 계정은 항상 TOTP 하나가 온다.
        return {
          status: 'CHALLENGE_REQUIRED',
          loginType: data.loginType,
          deviceState: data.deviceState,
          methods: data.channels ?? [],
          recentMethod: data.lastUsedChannel,
          deviceRegisteredToOtherAccount: data.deviceRegisteredToOtherAccount,
          challengeToken: data.challengeToken,
          registeredUserIdMasked: data.registeredUserIdMasked,
        };
    }
  },

  sendCode: async ({ challengeToken, channel, signal }) => {
    const data = await apiJson('/api/auth/otp/send', serverSendCodeSchema, {
      method: 'POST',
      body: { challengeToken, channel },
      signal,
    });
    return {
      expiresInSeconds: data.expiresInSeconds,
      resendAfterSeconds: data.resendAfterSeconds,
      destination: data.maskedDestination ?? data.maskedPhone,
      remainingSends: data.remainingSends,
    };
  },

  verifyCode: async ({ challengeToken, channel, code: otp, signal }): Promise<VerifyApiResult> => {
    // 사용자가 흐름을 취소하면(`signal`) 응답이 와도 토큰을 적용하지 않는다(`apiTokenJson`, `challenge-vault`).
    const { data, adoptIssuedToken } = await apiTokenJson('/api/auth/otp/verify', serverVerifyStepSchema, {
      method: 'POST',
      body: { challengeToken, channel, otp },
      signal,
    });
    return data.step === 'SUCCESS' ? completeLogin(data, adoptIssuedToken) : toTempPasswordRequired(data);
  },

  /**
   * `POST /api/auth/logout` (Bearer, 본문 없음): 현재 세션 토큰이면 서버 세션을 지운다(이후 그 토큰은 401 `SESSION_EXPIRED`).
   * 토큰이 없거나 이미 무효여도 200 `{ loggedOut: true }`(멱등). 401이 와도 세션 종료 안내를 띄우지 않는다: 호출자가 곧 로컬 로그아웃한다.
   */
  logout: async ({ signal }) => {
    await apiJson('/api/auth/logout', loggedOutSchema, { method: 'POST', signal, endSessionOnUnauthorized: false });
  },
};

function resolveAuthApi(): AuthApi {
  // `__DEV__`는 빌드 타임 상수다: 릴리스 번들에서는 이 분기(와 mock 모듈)가 제거된다.
  if (__DEV__ && env.apiMock) {
    return (require('./auth-api.mock') as { mockAuthApi: AuthApi }).mockAuthApi;
  }
  return realAuthApi;
}

export const authApi: AuthApi = resolveAuthApi();
