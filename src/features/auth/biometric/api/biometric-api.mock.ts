import { setAccessToken } from '@/shared/api/session-token';

import type { BiometricApi } from './biometric-api';
import { completeLogin } from '../../session/api/login-completion';
import { UserType } from '../../session/model/user-type';
import type { BiometricChallenge } from '../../shared/model/schemas';
import { keyIdOf } from '../model/biometric-key';
import { CHALLENGE_AUDIENCE, CHALLENGE_AUTHORIZED_PARTY } from '../model/jws';

/**
 * 서버가 없을 때(`EXPO_PUBLIC_API_MOCK=1`) 쓰는 개발 전용 대역. JWS 서명은 검증하지 않는다(실제 키·프롬프트·JWS 조립 경로는 그대로 탄다).
 * 등록 여부와 키 ID는 앱 실행 동안만 기억한다. 등록돼 있으면 mock 로그인의 `bio` 계정이 인증번호 대신 생체 단계로 간다(`auth-api.mock.ts`).
 * 키 ID는 서버처럼 받은 공개키(SPKI DER)의 SHA-256 hex로 계산한다. 앞 8글자를 challenge `keyId`·로그인 `biometricKeyId`로 준다.
 */
let enrolledKeyId: string | null = null;

export const isMockBiometricEnrolled = () => enrolledKeyId !== null;

/** 서버가 로그인 응답에 싣는 키 ID 앞 8글자(등록 안 됐으면 없음). */
export const mockBiometricKeyIdPrefix = () => enrolledKeyId?.slice(0, 8);

/** 서버가 2단계(인증번호·생체) 통과마다 새로 주는 기기 비밀키의 대역. 명백한 더미 값이다. */
export const mockDeviceSecret = () => `mock-device-secret-${Date.now()}`;

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 450));

export const mockBiometricChallenge = (purpose: 'ENROLL' | 'LOGIN'): BiometricChallenge => ({
  challengeId: `mock-bio-${Date.now()}`,
  claims: { nonce: `${Math.random()}`, aud: CHALLENGE_AUDIENCE, azp: CHALLENGE_AUTHORIZED_PARTY, purpose, dih: 'mock' },
  expiresInSeconds: 120,
  ...(purpose === 'LOGIN' ? { keyId: mockBiometricKeyIdPrefix() } : {}),
});

export const mockBiometricApi: BiometricApi = {
  async requestEnrollChallenge() {
    await wait();
    // 로그인 5분 뒤에는 서버처럼 본인 확인(step-up)을 요구한다(`step-up-api.mock.ts`).
    const { assertMockStepUpForEnroll } = await import('../../step-up/api/step-up-api.mock');
    assertMockStepUpForEnroll();
    return mockBiometricChallenge('ENROLL');
  },
  async enroll({ publicKey }) {
    await wait();
    enrolledKeyId = await keyIdOf(publicKey);
    return { keyId: enrolledKeyId };
  },
  async remove() {
    await wait();
    enrolledKeyId = null;
  },
  async verify({ signal }) {
    await wait();
    if (signal?.aborted) throw new Error('Aborted');
    // 실제 응답과 같은 경로(`completeLogin`)로 토큰을 적용하고 회전된 기기 비밀키를 저장한다.
    return completeLogin(
      {
        step: 'SUCCESS',
        userType: UserType.Mid,
        accessToken: 'mock-access-token',
        loginType: 1,
        biometricEnrolled: true,
        biometricKeyId: mockBiometricKeyIdPrefix(),
        deviceSecret: mockDeviceSecret(),
      },
      setAccessToken,
    );
  },
};
