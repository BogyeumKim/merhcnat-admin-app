import { setAccessToken } from '@/shared/api/session-token';

import type { BiometricApi } from './biometric-api';
import type { BiometricChallenge } from '../model/schemas';
import { UserType } from '../model/user-type';

/**
 * 서버가 없을 때(`EXPO_PUBLIC_API_MOCK=1`) 쓰는 개발 전용 대역. JWS 서명은 검증하지 않는다(실제 키·프롬프트·JWS 조립 경로는 그대로 탄다).
 * 등록 여부는 앱 실행 동안만 기억한다. 등록돼 있으면 mock 로그인의 `bio` 계정이 인증번호 대신 생체 단계로 간다(`auth-api.mock.ts`).
 */
let enrolled = false;

export const isMockBiometricEnrolled = () => enrolled;

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 450));

export const mockBiometricChallenge = (purpose: 'ENROLL' | 'LOGIN'): BiometricChallenge => ({
  challengeId: `mock-bio-${Date.now()}`,
  claims: { nonce: `${Math.random()}`, aud: 'mock', azp: 'mock', purpose, dih: 'mock' },
  expiresInSeconds: 120,
});

export const mockBiometricApi: BiometricApi = {
  async requestEnrollChallenge() {
    await wait();
    return mockBiometricChallenge('ENROLL');
  },
  async enroll() {
    await wait();
    enrolled = true;
  },
  async remove() {
    await wait();
    enrolled = false;
  },
  async verify({ signal }) {
    await wait();
    if (signal?.aborted) throw new Error('Aborted');
    setAccessToken('mock-access-token');
    return { status: 'AUTHENTICATED', userType: UserType.Mid, biometric: { eligible: true, enrolled: true } };
  },
};
