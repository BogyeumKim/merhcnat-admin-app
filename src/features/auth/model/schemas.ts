import { z } from 'zod';

import { isUserType, type UserType } from './user-type';

const challengeMethodSchema = z.enum(['TOTP', 'SMS', 'EMAIL', 'KAKAO']);

/** 인증 수단 하나와, 서버가 이미 마스킹한 수신처(`010-****-0000`, `te****@example.com`). TOTP는 수신처가 없다. */
const challengeOptionSchema = z.object({ method: challengeMethodSchema, destination: z.string().optional() });

/**
 * 서버 `channels`: 예전 형식(문자열 배열)과 새 형식(`{ channel, destination }` 배열)을 모두 받는다.
 * 서버는 user의 휴대폰 컬럼이 비어 있지 않으면 KAKAO·SMS, 이메일 컬럼이 비어 있지 않으면 EMAIL만 내려준다(앱은 거르지 않는다).
 */
const serverChannelsSchema = z.array(
  z.union([
    challengeMethodSchema.transform((method) => ({ method })),
    z.looseObject({ channel: challengeMethodSchema, destination: z.string().optional() }).transform(({ channel, destination }) => ({
      method: channel,
      destination,
    })),
  ]),
);
const deviceStateSchema = z.enum(['NONE', 'MATCH', 'CHANGED']);

const userTypeSchema = z.custom<UserType>(isUserType, { message: 'Unsupported user type' });

/**
 * 서버가 준 생체 서명 요청(등록·로그인 공통, JWS 계약: 서버 커밋 2729139). `claims`(DPoP RFC 9449 방식)는 해석하지 않고
 * 그대로 JWS claims에 복사하고 서명할 때 `iat`만 더한다(`biometric-login.ts`). 필수 claims만 검증하고 나머지도 그대로 둔다.
 * 값은 로그에 남기지 않는다.
 */
export const biometricChallengeSchema = z.looseObject({
  challengeId: z.string().min(1),
  expiresInSeconds: z.number().positive(),
  claims: z.looseObject({
    nonce: z.string().min(1),
    aud: z.string().min(1),
    azp: z.string().min(1),
    purpose: z.string().min(1),
    dih: z.string().min(1),
  }),
});

/** 로그인 완료: 액세스 토큰이 메모리에 있고 계정 유형을 알고 있다. */
export const authenticatedSchema = z.object({
  status: z.literal('AUTHENTICATED'),
  userType: userTypeSchema,
  /** 서버가 확인한 로그인 아이디(`data.userId`). 비밀번호 규칙 힌트에만 쓰며 메모리에만 둔다. 없으면 입력한 값으로 대신한다. */
  userId: z.string().optional(),
  /**
   * 생체 로그인 상태(로그인 완료 시점의 서버 값). `eligible`: 메시지 코드 계정(`loginType` 1)이라 생체 로그인 대상,
   * `enrolled`: 서버에 이 기기의 생체 키가 등록돼 있음. 앱은 로컬 키를 이 값에 맞춘다(`biometric-login.ts`).
   */
  biometric: z.object({ eligible: z.boolean(), enrolled: z.boolean() }),
});

/** 서버 `loginType`: 1 = 메시지 코드(카카오·문자·이메일 OTP, 생체 로그인 대상), 0 = TOTP(매 로그인 코드, 생체 제외). */
export const MESSAGE_LOGIN_TYPE = 1;

/** 로그인 완료(`step: SUCCESS`)와 비밀번호 변경 성공에 오는 새 액세스 토큰. 없거나 빈 값이면 `INVALID_RESPONSE`. 메모리에만 두고 로그로 남기지 않는다. */
const issuedAccessTokenSchema = z.string().min(1);

/**
 * 비밀번호는 통과했지만 일회용 코드가 아직 필요하다. 아직 토큰은 없다.
 * `loginType` 0 = 인증 앱(TOTP), 1 = 메시지 코드(KAKAO / SMS / EMAIL)이며 사용자가 `methods` 중에서 고른다.
 */
export const challengeRequiredSchema = z.object({
  status: z.literal('CHALLENGE_REQUIRED'),
  loginType: z.union([z.literal(0), z.literal(1)]),
  /** `NONE` / `CHANGED`: 새 기기 안내를 먼저 보여준다. */
  deviceState: deviceStateSchema,
  /** 비어 있으면 연락처가 하나도 없는 계정: 인증 시트가 "등록된 연락처가 없어요"를 보여준다. */
  methods: z.array(challengeOptionSchema),
  /** 이 사용자가 마지막으로 인증에 성공한 수단("최근 사용" 배지). 이력이 없으면 없다. */
  recentMethod: challengeMethodSchema.optional(),
  /** `CHANGED`일 때 이 기기(또는 본인의 다른 기기)에 지금 등록된 아이디(서버 마스킹). 다른 계정 기기면 그 계정의 마스킹 아이디. `NONE`/`MATCH`는 없음. */
  registeredUserIdMasked: z.string().optional(),
  /** 이 기기가 다른 계정에 등록돼 있음. 그 계정의 마스킹 아이디는 `registeredUserIdMasked`로 온다. */
  deviceRegisteredToOtherAccount: z.boolean().optional(),
  /** 서버가 아닌 앱이 설정: 사용자가 방금 입력한 ID(메모리 전용, 기기 변경 안내에 표시). */
  enteredUserId: z.string().optional(),
  /**
   * 이 기기에 생체 키가 등록된 메시지 코드 계정(`BIOMETRIC_REQUIRED`): 인증번호 대신 생체 서명으로 확인한다.
   * 생체가 실패·취소되면 같은 challenge로 인증번호 시트를 연다(`methods`가 그 수단이다). 인증 흐름 store에는 넣지 않는다.
   */
  biometric: biometricChallengeSchema.optional(),
});

/**
 * 로그인 단계 API(login·otp/verify·password/temp)의 200 본문. 분기는 본문 `step`으로 한다(status는 모두 200).
 * `SUCCESS` = 로그인 완료(`accessToken`, `deviceSecret`은 이번에 기기를 등록했을 때만 한 번).
 * 앱이 쓰지 않는 필드(`loginType`, `deviceState`, `passwordChangedAt` 등)는 검증하지 않고 통과시킨다.
 * 비밀번호 변경 요구 플래그 두 개(필수·건너뛰기 가능)도 그중 하나다: 서버는 `SUCCESS`에서 항상 `false`로 보낸다(2026-11-29 확정).
 * 임시·만료 비밀번호는 토큰 없이 `PASSWORD_CHANGE_REQUIRED`로만 오므로 앱은 이 두 필드로 분기하지 않는다.
 */
export const serverLoginSuccessSchema = z.looseObject({
  step: z.literal('SUCCESS'),
  userType: userTypeSchema,
  accessToken: issuedAccessTokenSchema,
  /** 이 기기를 등록했을 때만 한 번 온다: SecureStore에 보관(`device-secret`). */
  deviceSecret: z.string().min(1).optional(),
  /** 계약상 함께 온다. 로그·화면 출력 없이 세션 메모리에만 둔다. */
  userId: z.string().min(1).optional(),
  /** 1 = 메시지 코드, 0 = TOTP(`MESSAGE_LOGIN_TYPE`). 생체 로그인 대상 판단에만 쓴다. */
  loginType: z.number().int().nullish(),
  /** 이 기기에 서버 생체 키가 등록돼 있는지. 없으면(이전 서버) 미등록으로 본다. */
  biometricEnrolled: z.boolean().optional(),
});

/** `MFA_REQUIRED` = 비밀번호는 통과했으나 코드가 아직 필요하다. 로그인이 아니며 토큰이 없다. */
const serverMfaRequiredSchema = z.looseObject({
  step: z.literal('MFA_REQUIRED'),
  loginType: z.union([z.literal(0), z.literal(1)]),
  deviceState: deviceStateSchema,
  /** 빈 배열은 정상: 연락처가 없는 계정(인증 시트가 안내). */
  channels: serverChannelsSchema.optional(),
  lastUsedChannel: challengeMethodSchema.optional(),
  challengeToken: z.string().min(1),
  registeredUserIdMasked: z.string().optional(),
  deviceRegisteredToOtherAccount: z.boolean().optional(),
});

/** `PASSWORD_CHANGE_REQUIRED`(로그인·코드 검증 공통): 토큰이 없고 `POST /api/auth/password/temp`로 변경해야 로그인된다. */
const serverPasswordChangeRequiredSchema = z.looseObject({
  step: z.literal('PASSWORD_CHANGE_REQUIRED'),
  challengeToken: z.string().min(1),
  userId: z.string().min(1).optional(),
  /** 같은 변경 흐름의 사유(문구만 다름). 없으면 임시비밀번호. */
  reason: z.enum(['TEMP_PASSWORD', 'PASSWORD_EXPIRED']).optional(),
});

/**
 * `BIOMETRIC_REQUIRED` = 비밀번호는 통과, 이 기기에 생체 키가 등록된 메시지 코드 계정이라 인증번호 대신 생체 서명을 요구한다.
 * **잠정 스키마**(서버 계약 확정 대기): `challengeToken`(생체 검증과 인증번호 대체 수단에 같이 씀), 생체 challenge, 인증번호 수단(`channels`).
 */
const serverBiometricRequiredSchema = z.looseObject({
  step: z.literal('BIOMETRIC_REQUIRED'),
  challengeToken: z.string().min(1),
  biometric: biometricChallengeSchema,
  deviceState: deviceStateSchema.optional(),
  channels: serverChannelsSchema.optional(),
  lastUsedChannel: challengeMethodSchema.optional(),
});

/** `POST /api/auth/login`: 네 단계 모두 올 수 있다. */
export const serverLoginStepSchema = z.discriminatedUnion('step', [
  serverLoginSuccessSchema,
  serverMfaRequiredSchema,
  serverBiometricRequiredSchema,
  serverPasswordChangeRequiredSchema,
]);

/** `POST /api/auth/otp/verify`: 로그인 완료 또는 임시비밀번호 변경 필요. */
export const serverVerifyStepSchema = z.discriminatedUnion('step', [serverLoginSuccessSchema, serverPasswordChangeRequiredSchema]);

/** `PUT /api/users/me/password`의 200 본문: 세션을 교체한 새 토큰. */
export const serverPasswordChangedSchema = z.looseObject({ accessToken: issuedAccessTokenSchema });

/** `POST /api/auth/otp/send`의 200 본문. 서버가 마스킹한 수신처가 앱이 보는 유일한 값이다(`maskedPhone`은 이전 이름). */
export const serverSendCodeSchema = z.looseObject({
  expiresInSeconds: z.number().positive(),
  resendAfterSeconds: z.number().nonnegative(),
  maskedDestination: z.string().optional(),
  maskedPhone: z.string().optional(),
  /** 이 challenge에서 남은 발송 횟수. 형식이 어긋나도 발송 성공을 막지 않도록 무시한다. */
  remainingSends: z.number().int().nonnegative().optional().catch(undefined),
});

export type ServerLoginSuccess = z.infer<typeof serverLoginSuccessSchema>;
export type BiometricChallenge = z.infer<typeof biometricChallengeSchema>;
export type ServerPasswordChangeRequired = z.infer<typeof serverPasswordChangeRequiredSchema>;

export type ChallengeMethod = z.infer<typeof challengeMethodSchema>;
export type ChallengeOption = z.infer<typeof challengeOptionSchema>;
export type DeviceState = z.infer<typeof deviceStateSchema>;
export type Authenticated = z.infer<typeof authenticatedSchema>;
export type ChallengeRequired = z.infer<typeof challengeRequiredSchema>;
/** 임시비밀번호 계정: 새 비밀번호를 등록하기 전에는 토큰이 없고 홈으로 갈 수 없다. */
type TempPasswordRequired = { status: 'TEMP_PASSWORD_REQUIRED'; reason?: 'TEMP_PASSWORD' | 'PASSWORD_EXPIRED' };
export type LoginResult = Authenticated | ChallengeRequired | TempPasswordRequired;
/** API가 mutation에 넘기는 값: challenge 토큰은 거기서 분리해 메모리(`challenge-vault`, `temp-password-vault`)에 보관한다. */
export type TempPasswordApiResult = TempPasswordRequired & { challengeToken: string; userId?: string };
export type LoginApiResult = Authenticated | (ChallengeRequired & { challengeToken: string }) | TempPasswordApiResult;
export type VerifyApiResult = Authenticated | TempPasswordApiResult;
export type VerifyResult = Authenticated | TempPasswordRequired;
export type SendCodeResult = {
  expiresInSeconds: number;
  resendAfterSeconds: number;
  /** 서버가 알려준 경우, 코드를 보낸 마스킹된 수신처(전화번호 또는 이메일). */
  destination?: string;
  /** 서버가 알려준 경우, 이 challenge에서 남은 발송 횟수. 화면에는 아직 쓰지 않는다. */
  remainingSends?: number;
};
