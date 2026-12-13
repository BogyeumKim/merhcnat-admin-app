import * as AppIntegrity from '@expo/app-integrity';
import { CodedError } from 'expo';

/** Play Integrity가 토큰 제공자를 오래 써서 만료되면 주는 오류(Expo 문서: 다시 준비하고 요청한다). */
const PROVIDER_INVALID = 'ERR_APP_INTEGRITY_PROVIDER_INVALID';

let prepared: Promise<void> | null = null;

/**
 * Play Integrity standard request의 토큰 제공자 준비(앱 실행 때 미리, 수 초 걸릴 수 있다). 준비는 실행마다 한 번이고
 * 실패하면 캐시하지 않아 다음 로그인에서 다시 시도한다(Play 서비스 없는 에뮬레이터는 매번 실패한다).
 */
export function preparePlayIntegrity(cloudProjectNumber: string): Promise<void> {
  prepared ??= AppIntegrity.prepareIntegrityTokenProviderAsync(cloudProjectNumber).catch((error: unknown) => {
    prepared = null;
    throw error;
  });
  return prepared;
}

/** 서버 nonce를 `requestHash`로 넣은 Play Integrity 토큰. 서버가 Google에서 복호화해 `requestHash`와 판정을 확인한다. */
export async function requestPlayIntegrityToken(cloudProjectNumber: string, nonce: string): Promise<string> {
  await preparePlayIntegrity(cloudProjectNumber);
  try {
    return await AppIntegrity.requestIntegrityCheckAsync(nonce);
  } catch (error) {
    if (!(error instanceof CodedError) || error.code !== PROVIDER_INVALID) throw error;
    prepared = null;
    await preparePlayIntegrity(cloudProjectNumber);
    return AppIntegrity.requestIntegrityCheckAsync(nonce);
  }
}
