import * as AppIntegrity from '@expo/app-integrity';
import { CodedError } from 'expo';
import { CryptoDigestAlgorithm, digest } from 'expo-crypto';

import { base64UrlEncode } from '../../biometric/model/jws';

/** 토큰 제공자가 만료됨(Google 문서: 다시 준비한 뒤 요청한다). `@expo/app-integrity`가 `INTEGRITY_TOKEN_PROVIDER_INVALID`를 이 코드로 준다. */
const PROVIDER_INVALID = 'ERR_APP_INTEGRITY_PROVIDER_INVALID';

let prepared: Promise<void> | null = null;

/**
 * Play Integrity standard request의 토큰 제공자 준비(Google 권장: 앱 시작 때 미리 한 번, 수 초 걸릴 수 있다).
 * 실패는 캐시하지 않아 다음 로그인에서 다시 시도한다(Play 서비스 없는 에뮬레이터는 매번 실패한다).
 */
export function preparePlayIntegrity(cloudProjectNumber: string): Promise<void> {
  prepared ??= AppIntegrity.prepareIntegrityTokenProviderAsync(cloudProjectNumber).catch((error: unknown) => {
    prepared = null;
    throw error;
  });
  return prepared;
}

/** 서버 계약 `requestHash` = base64url(SHA-256(nonce의 UTF-8 바이트)), 패딩 없음(43자). */
export async function integrityRequestHash(nonce: string): Promise<string> {
  return base64UrlEncode(new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, new TextEncoder().encode(nonce))));
}

/** 서버 nonce로 만든 `requestHash`를 담은 Play Integrity 토큰. 서버가 Google에서 복호화해 `requestHash`와 판정을 확인한다. */
export async function requestPlayIntegrityToken(cloudProjectNumber: string, nonce: string): Promise<string> {
  const requestHash = await integrityRequestHash(nonce);
  await preparePlayIntegrity(cloudProjectNumber);
  try {
    return await AppIntegrity.requestIntegrityCheckAsync(requestHash);
  } catch (error) {
    if (!(error instanceof CodedError) || error.code !== PROVIDER_INVALID) throw error;
    prepared = null;
    await preparePlayIntegrity(cloudProjectNumber);
    return AppIntegrity.requestIntegrityCheckAsync(requestHash);
  }
}
