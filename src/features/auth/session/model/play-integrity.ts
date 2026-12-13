import { type NativeModule, requireOptionalNativeModule } from 'expo';

/**
 * 로컬 Expo 모듈 `modules/play-integrity`(Android 전용): Play Integrity **classic** request. 서버가 토큰의 `requestDetails.nonce`를
 * 로그인 nonce와 비교하므로 standard request(`requestHash`)를 쓰는 `@expo/app-integrity`가 아니라 classic이다.
 * 실패는 `ERR_PLAY_INTEGRITY_<Play 오류 코드>`로 거부된다(예: Play 서비스 없는 에뮬레이터 `-1` API_NOT_AVAILABLE).
 */
declare class PlayIntegrityModule extends NativeModule {
  requestIntegrityTokenAsync(nonce: string, cloudProjectNumber: string | null): Promise<string>;
}

/** iOS와 모듈을 넣기 전에 만든 빌드에서는 `null`(provider 없음). */
export const playIntegrity = requireOptionalNativeModule<PlayIntegrityModule>('PlayIntegrity');
