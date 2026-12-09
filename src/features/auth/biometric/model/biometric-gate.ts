import * as LocalAuthentication from 'expo-local-authentication';

import { getAccessToken, getSessionGeneration } from '@/shared/api/session-token';
import { translate } from '@/shared/i18n';

import { cancelBiometricPrompt } from './cancel-biometric-prompt';

/**
 * 민감한 앱 내 동작(예정: 설정 > 홈 금액 숨기기 토글) 앞에 두는 기기 본인 확인 게이트.
 * 로그인과 무관하다(생체 인증 로그인은 서버가 서명을 검증하는 `biometric-login.ts`): 이 게이트는 로그인한 뒤 "지금 폰을 든 사람이 기기 주인인지"만 확인한다.
 *
 * 범위(2026-12-02 결정): **현재 로그인 세션 동안 한 번.** 성공하면 같은 세션에서는 다시 묻지 않고,
 * 로그아웃·세션 종료(`signOutLocally`)·앱 종료(메모리만 사용)에 초기화된다. 결과를 어디에도 저장하지 않는다.
 *
 * - `verified`: 확인됨(이번 세션에서 이미 확인했으면 프롬프트 없이 바로).
 * - `cancelled`: 사용자가 닫음(시스템·다른 앱이 끊은 경우 포함). 호출자는 조용히 원래 상태로 둔다.
 * - `unavailable`: 기기에 잠금(생체·암호)이 전혀 없음. 확인할 수단이 없으므로 호출자가 안내한다.
 * - `lockedOut`: 실패가 반복돼 OS가 잠시 잠금. 호출자가 안내한다.
 * - `failed`: 그 밖의 실패(인식 실패, 시간 초과, 알 수 없는 오류).
 *
 * 보안 모델(OWASP MASTG "event-bound" 로컬 인증): **화면 개인정보 게이트이지 권한 경계가 아니다.**
 * - 보장: 잠금이 풀린 폰을 잠깐 집어 든 사람·어깨 너머로 보는 사람이 기기 잠금(생체·암호) 없이 이 동작을 하지 못한다.
 * - 보장하지 않음: 결과가 JS 메모리의 값이라 루팅·탈옥·후킹(Frida 등) 환경에서는 우회된다. 서버는 이 결과를 모르고 믿지도 않는다.
 * - 그러므로 서버 데이터 접근·쓰기 동작(정산 계좌 변경, 결제 취소 등)을 이 게이트에 맡기지 않는다. 그런 동작은 서버가 검증하는
 *   재인증(step-up)이 필요하다(`docs/pending-decisions.md`). 결과를 헤더·본문으로 서버에 보내지 않는다.
 */
export type BiometricGateResult = 'verified' | 'cancelled' | 'unavailable' | 'lockedOut' | 'failed';

/** 확인에 성공한 세션 세대. 세대는 로그아웃마다 바뀌므로 다른 세션의 성공이 섞이지 않는다. */
let verifiedGeneration: number | null = null;
/**
 * 진행 중인 확인. 버튼을 연달아 눌러도 프롬프트를 하나만 띄운다(Android는 두 번째 호출을 `app_cancel`로 돌려준다).
 * 세션이 끝나면 비운다: 끝난 세션의 프롬프트를 다음 세션 호출이 기다리지 않게.
 */
let pending: Promise<BiometricGateResult> | null = null;

function toGateResult(result: LocalAuthentication.LocalAuthenticationResult): BiometricGateResult {
  if (result.success) return 'verified';
  switch (result.error) {
    case 'user_cancel':
    case 'system_cancel':
    case 'app_cancel':
    case 'user_fallback':
      return 'cancelled';
    // 기기 암호까지 없는 경우: Android는 `not_enrolled`, iOS는 `passcode_not_set`. 생체 하드웨어만 없으면 기기 암호로 넘어가므로 여기 오지 않는다.
    case 'not_enrolled':
    case 'not_available':
    case 'passcode_not_set':
      return 'unavailable';
    case 'lockout':
      return 'lockedOut';
    default:
      return 'failed';
  }
}

async function authenticate(): Promise<BiometricGateResult> {
  // 로그인 세션이 없으면 확인할 대상(세션)도 없다: 프롬프트를 띄우지 않는다.
  if (getAccessToken() === null) return 'cancelled';
  const generation = getSessionGeneration();
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: translate('auth.biometric.prompt'),
    cancelLabel: translate('common.cancel'),
    // 생체 인증이 없거나 등록되지 않은 기기도 기기 암호(PIN·패턴·암호)로 확인한다(iOS `deviceOwnerAuthentication`, Android `DEVICE_CREDENTIAL`).
    disableDeviceFallback: false,
    // Android 'weak'(Class 2 이상 + 기기 암호)를 고른 이유:
    // 1) 이 게이트는 키(CryptoObject)를 풀지 않는 화면 확인이다. Android 문서는 암호 키를 묶을 때만 Class 3(strong)를 요구하며,
    //    Class 2는 잠금 화면 해제에 쓰이는 수준이라 "폰을 든 사람이 주인인가" 확인에 맞다(iOS에는 강약 구분이 없다).
    // 2) 'strong' + 기기 암호 조합은 Android 9·10(API 28·29)에서 androidx.biometric이 지원하지 않아 프롬프트 생성이 실패한다(minSdk 24).
    // 키를 생체 인증에 묶는 기능이 생기면 그때 별도 흐름으로 Class 3를 쓴다.
    biometricsSecurityLevel: 'weak',
  });
  // 프롬프트가 떠 있는 동안 로그아웃했으면(세대 변경) 그 결과는 끝난 세션의 것이다: 기억하지도, 성공으로 돌려주지도 않는다.
  if (generation !== getSessionGeneration() || getAccessToken() === null) return 'cancelled';
  const gateResult = toGateResult(result);
  if (gateResult === 'verified') verifiedGeneration = generation;
  return gateResult;
}

/**
 * 민감한 동작 전에 호출한다. 이번 세션에서 이미 확인했으면 즉시 `verified`, 아니면 OS 프롬프트를 띄운다.
 * 사용자 취소를 포함해 예외를 던지지 않고 결과로 돌려준다(네이티브 모듈 자체 오류만 `failed`).
 */
export async function requireBiometric(): Promise<BiometricGateResult> {
  if (verifiedGeneration !== null && verifiedGeneration === getSessionGeneration()) return 'verified';
  if (pending) return pending;
  const attempt = authenticate().catch((): BiometricGateResult => 'failed');
  pending = attempt;
  // 이 시도가 아직 현재 시도일 때만 비운다(그사이 세션이 끝나 비워졌거나 다음 시도로 바뀌었으면 건드리지 않음).
  void attempt.then(() => {
    if (pending === attempt) pending = null;
  });
  return attempt;
}

/**
 * 로그아웃·세션 종료에서 호출(`signOutLocally`: 사용자 로그아웃, 401 `SESSION_REPLACED`·`SESSION_EXPIRED`, 유휴 만료, 차단):
 * 다음 세션은 다시 확인한다. 떠 있는 프롬프트도 닫는다(Android, 로그인 화면 위에 끝난 세션의 프롬프트가 남지 않게).
 */
export function resetBiometricGate() {
  verifiedGeneration = null;
  if (pending) cancelBiometricPrompt();
  pending = null;
}
