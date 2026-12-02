import { setAccessToken } from '@/shared/api/session-token';

import type { BiometricApi } from './biometric-api';
import { UserType } from '../model/user-type';

/**
 * 서버가 없을 때(`EXPO_PUBLIC_API_MOCK=1`) 쓰는 개발 전용 대역. JWS 서명은 검증하지 않는다(실제 키·프롬프트·JWS 조립 경로는 그대로 탄다).
 * 등록 여부는 앱 실행 동안만 기억하며, 생체 로그인이 성공하면 등록된 것으로 본다(재실행 후에도 로컬 키로 로그인 확인 가능).
 * 결과는 메시지 코드 가맹점 계정(`merchant`)과 같다.
 */
let enrolled = false;

export const isMockBiometricEnrolled = () => enrolled;

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 450));
const challenge = () => ({
  challengeId: `mock-bio-${Date.now()}`,
  claims: { nonce: `${Math.random()}`, aud: 'mock', azp: 'mock', purpose: 'LOGIN', dih: 'mock' },
  expiresInSeconds: 120,
});

export const mockBiometricApi: BiometricApi = {
  async requestEnrollChallenge() {
    await wait();
    return challenge();
  },
  async enroll() {
    await wait();
    enrolled = true;
  },
  async remove() {
    await wait();
    enrolled = false;
  },
  async requestLoginChallenge() {
    await wait();
    return challenge();
  },
  async login() {
    await wait();
    enrolled = true;
    setAccessToken('mock-access-token');
    return { status: 'AUTHENTICATED', userType: UserType.Mid, biometric: { eligible: true, enrolled: true } };
  },
};
