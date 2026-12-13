import { isApiError } from '@/shared/api/errors';
import { APP_PLATFORM } from '@/shared/config/app-platform';
import { translate } from '@/shared/i18n';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';

import { biometricKey, keyIdOf, type SignResult } from './biometric-key';
import { hasMarker, readKeyId, readOwner, setMarker, writeKeyId, writeOwner } from './biometric-markers';
import { getBiometricSession, refreshBiometricStatus, setBiometricBusy } from './biometric-status';
import { assembleJws, jwsSigningInput } from './jws';
import { loadDeviceSecret } from '../../session/model/device-secret';
import type { Authenticated, BiometricChallenge, VerifyApiResult } from '../../shared/model/schemas';
import { biometricApi } from '../api/biometric-api';

/**
 * crypto-bound 생체 인증(설계 `docs/architecture/biometric-login.md`). 로그인은 항상 아이디·비밀번호이고, 이 기기에 생체 키가 등록된
 * 메시지 코드 계정은 비밀번호 다음 단계(`MFA_REQUIRED`의 `biometric`)에서 **인증번호 대신** 생체 서명으로 확인한다(2026-12-02 사용자 결정).
 * 서버가 준 일회용 challenge 값으로 JWS(ES256 compact)를 만들어 생체로만 풀리는 하드웨어 키로 서명하고 서버가 공개키로 검증한다.
 * 생체가 실패·취소·잠기면 같은 흐름에서 인증번호로 확인한다. 토큰 정책은 그대로다(매번 서버가 새 토큰, 메모리 전용).
 *
 * 기기에 남는 것: 하드웨어 개인키(밖으로 나오지 않음), SecureStore 표식 셋(비밀 아님, `biometric-markers.ts`: 등록됨·재등록 대기·주인 계정 해시),
 * kv-store "다시 보지 않기"(계정 해시). 기기당 한 계정만 생체를 쓴다: 다른 계정이 로그인하면 이전 계정의 키·표식을 지운다.
 * 등록·해제·상태 맞추기는 모듈 큐 하나로 직렬화한다(겹치면 서버·로컬이 어긋난다). JWS·challenge·deviceSecret은 로그로 남기지 않는다.
 *
 * 실패 처리. 서버는 기기 비밀키가 맞은 뒤의 서명 실패를 비밀번호 실패 횟수에 합산한다(5번째는 400 `ACCOUNT_LOCKED` → 기존 잠김 화면).
 * 앱은 실패한 challenge를 재시도하지 않는다:
 * - 취소·OS 생체 잠금·일시적 실패·서버 `BIOMETRIC_INVALID`: 키는 그대로 두고 인증번호로 확인한다(서버도 등록을 유지, 다음 로그인에 다시 생체).
 * - 키 무효(생체 정보 변경, 프롬프트 단계에서 감지): "재등록 대기"를 남기고 키와 "등록됨" 표식을 지운 뒤 인증번호로 확인한다
 *   → 로그인 뒤 재등록 안내 시트([다시 등록하기]/[나중에], `biometric-follow-up.ts`). 다른 사람의 생체가 추가됐을 수 있어
 *   조용히 다시 등록하지 않는다(OWASP MASTG-BEST-0037: 사용자를 재인증으로 안내해 새 키를 만든다). [나중에]는 서버 등록도 해제한다.
 * 기기 비밀키: 인증번호·생체 확인 모두 성공마다 새 비밀키를 준다(회전, 서버 2eb8a6c). `completeLogin`이 토큰 적용 전에 저장하므로
 * 로그인 뒤 등록·재등록은 항상 새 값을 보낸다(이전 값이면 400 `DEVICE_NOT_FOUND`).
 */

/** 로컬 키와 "등록됨" 표식·keyId를 지운다. "재등록 대기"·주인은 호출자가 정한다. */
async function clearLocalKey(): Promise<void> {
  await biometricKey.deleteKey().catch(() => undefined);
  await setMarker('enrolled', false);
  await writeKeyId(null);
}

/** 로컬 생체 흔적을 모두 지운다(키, 표식, 주인). 해제·다른 계정 로그인·TOTP 계정. "다시 보지 않기"는 계정별 값이라 두어도 섞이지 않는다. */
async function wipeLocal(): Promise<void> {
  await clearLocalKey();
  await setMarker('reenrollPending', false);
  await setMarker('foreignKeyPending', false);
  await writeOwner(null);
}

/**
 * 키가 무효가 됨(생체 정보 변경): 로그인 뒤 재등록 안내 시트로 본인이 다시 켤지 고르게 한다.
 * "재등록 대기"를 먼저 기록한다: 키·"등록됨"을 지운 뒤 앱이 끝나면 표식 없이 키만 사라져 안내 없이 일반 제안으로 떨어진다.
 */
async function invalidateLocalKey(): Promise<void> {
  await setMarker('reenrollPending', true);
  await clearLocalKey();
}

/** 등록·해제·상태 맞추기 직렬화 큐. 진행 중이면 상태에 `busy`로 알려 설정 토글을 막는다. 큐 안의 작업은 서로를 부르지 않는다(교착 방지). */
let queueTail: Promise<void> = Promise.resolve();
let queued = 0;

function serialized<T>(task: () => Promise<T>): Promise<T> {
  queued += 1;
  setBiometricBusy(true);
  const run = queueTail.then(task);
  queueTail = run.then(
    () => undefined,
    () => undefined,
  );
  return run.finally(() => {
    queued -= 1;
    if (queued === 0) setBiometricBusy(false);
  });
}

type SignedChallenge = { status: 'signed'; jws: string } | { status: Exclude<SignResult['status'], 'signed'> };

/** JWS 헤더. `kid`는 선택이고(넣으면 keyId와 같아야 함) 서버는 저장된 공개키로 검증하므로 넣지 않는다. */
const JWS_HEADER = { alg: 'ES256', typ: 'JWT' } as const;

/** challenge 용도(`claims.purpose`). 로그인 단계는 `LOGIN`, 등록은 `ENROLL`(서버 계약). */
type ChallengePurpose = 'LOGIN' | 'ENROLL';

/**
 * 챌린지 → JWS 서명 입력 → 생체 프롬프트 안에서 하드웨어 서명(DER) → JWS compact(ES256 r‖s).
 * 서버 claims는 그대로 복사하고 `iat`(초)만 더한다(서버 허용 ±300초, 실제 만료는 서버의 120초). `exp`는 선택이라 넣지 않는다(기기 시계 오차로 거부될 여지를 없앤다).
 * 서명 전에 용도를 확인한다: 다른 용도의 challenge에는 프롬프트 없이 서명하지 않는다(`failed`).
 * `aud`·`azp`의 기대값 상수는 이 저장소 문서에서 확인하지 못해 형식(비어 있지 않음, `schemas.ts`)만 본다(서버 세션 확인 대기).
 */
async function signChallenge(
  challenge: BiometricChallenge,
  purpose: ChallengePurpose,
  title: string,
  cancelLabel: string,
): Promise<SignedChallenge> {
  if (challenge.claims.purpose !== purpose) return { status: 'failed' };
  const claims = { ...challenge.claims, iat: Math.floor(Date.now() / 1000) };
  const signingInput = jwsSigningInput(JWS_HEADER, claims);
  const signed = await biometricKey.sign(signingInput, {
    title,
    // Android 기본 부제목(영문)을 쓰지 않도록 항상 넘긴다. iOS는 시스템 문구를 쓴다.
    subtitle: translate('auth.biometricLogin.promptSubtitle'),
    cancelLabel,
  });
  if (signed.status !== 'signed') return signed;
  try {
    return { status: 'signed', jws: assembleJws(signingInput, signed.derSignature) };
  } catch {
    // DER 형식이 아니면(백엔드 이상) 보낼 수 없다.
    return { status: 'failed' };
  }
}

/**
 * 인증번호로 확인해야 하는 이유(`auth.biometricLogin.fallback.<reason>`). 안내하지 않는 것(`isNotifiedFallback`이 거름):
 * `cancelled`는 사용자가 [인증번호로 받기]를 고른 것, `skipped`는 이 기기에 키·기기 비밀키가 없어 서버의 `biometric` 블록을 무시한 것.
 */
export type BiometricFallbackReason = 'cancelled' | 'skipped' | 'lockedOut' | 'changed' | 'invalid' | 'unavailable' | 'failed';
export type NotifiedFallbackReason = Exclude<BiometricFallbackReason, 'cancelled' | 'skipped'>;
export const isNotifiedFallback = (reason: BiometricFallbackReason): reason is NotifiedFallbackReason =>
  reason !== 'cancelled' && reason !== 'skipped';

export type BiometricVerifyOutcome = { kind: 'verified'; result: VerifyApiResult } | { kind: 'useCode'; reason: BiometricFallbackReason };

/**
 * 로그인 생체 단계(`MFA_REQUIRED`의 `biometric`): 생체 프롬프트 안에서 challenge를 서명해 서버에 보낸다. 프롬프트의 취소 버튼이 [인증번호로 받기]다.
 * 서버 차단 오류(점검·잠김·정지 등)는 그대로 던진다. `challengeToken`과 `signal`은 인증번호 단계와 같은 challenge(`challenge-vault`)의 것이다.
 * 용도가 `LOGIN`이 아닌 challenge는 서명하지 않고 인증번호로 간다(`failed`).
 */
export async function verifyWithBiometric(
  challenge: BiometricChallenge,
  challengeToken: string,
  signal: AbortSignal,
): Promise<BiometricVerifyOutcome> {
  // 서버는 등록됐다고 보지만 이 기기에 키나 기기 비밀키가 없다(키 무효화 뒤 재등록 전, 앱 데이터 삭제 등): `biometric` 블록을 무시하고
  // 프롬프트·안내 없이 같은 challengeToken으로 인증번호를 진행한다(서버 확인: 남은 생체 challenge는 120초 뒤 저절로 사라진다).
  // 로그인 뒤 상태 맞추기가 정리한다(재등록 대기면 안내 시트).
  const deviceSecret = await loadDeviceSecret();
  if (!deviceSecret || !(await biometricKey.hasKey())) return { kind: 'useCode', reason: 'skipped' };
  // 서버에 등록된 키(앞 8글자, 서버 f913f0c)가 이 기기 키가 아니면 서명하지 않고 같은 challengeToken으로 인증번호를 진행한다(안내 없음).
  // 로그인 뒤 상태 맞추기가 완료 응답의 `biometricKeyId`로 다시 비교해 "이 기기에서 등록하지 않은 생체 키" 안내를 띄운다.
  // 확인할 수 없음(`unknown`, 저장소 읽기 실패)도 서명하지 않는다: 인증번호는 언제나 안전한 쪽이다.
  if ((await compareLocalKeyId(challenge.keyId)) !== 'match') return { kind: 'useCode', reason: 'skipped' };

  const signed = await signChallenge(challenge, 'LOGIN', translate('auth.biometricLogin.prompt'), translate('auth.biometricLogin.useCode'));
  switch (signed.status) {
    case 'signed':
      break;
    case 'invalidated':
      // 로그인 전이라 큐 밖이다. 이때는 등록·해제(로그인한 세션 전용)가 돌지 않는다.
      await invalidateLocalKey();
      return { kind: 'useCode', reason: 'changed' };
    case 'cancelled':
    case 'lockedOut':
    case 'unavailable':
    case 'failed':
      return { kind: 'useCode', reason: signed.status };
  }

  try {
    const result = await biometricApi.verify({ challengeToken, challengeId: challenge.challengeId, jws: signed.jws, deviceSecret, signal });
    return { kind: 'verified', result };
  } catch (error) {
    // 서버 거부는 등록을 유지한다(서버 계약): 키는 지우지 않고 인증번호로 확인한다. 키가 실제로 무효면 프롬프트 단계에서 `invalidated`로 잡힌다.
    if (isApiError(error) && error.code === 'BIOMETRIC_INVALID') return { kind: 'useCode', reason: 'invalid' };
    throw error;
  }
}

type KeyIdComparison = 'match' | 'mismatch' | 'unknown';

/**
 * 서버가 준 키 ID 앞 8글자와 로컬 키의 키 ID를 비교한다.
 * - 서버 값이 없으면(구버전 서버, 서버에 키 없음) `match`: 기존 규칙(표식·키 존재, 서버 `biometricEnrolled`)을 따른다.
 * - 로컬 값이 없으면(`absent`) 이 기능 전에 등록한 키다: 공개키를 프롬프트 없이 다시 읽어 키 ID를 계산해 채운 뒤 비교한다.
 *   공개키를 읽지 못하면(iOS가 생체에 묶인 키 조회를 거부할 수 있음) 그 키에 한해 `match`로 본다(이전 동작 유지).
 * - 로컬 값을 읽지 못하면(`unreadable`, 저장소 오류) `unknown`: 결론 내리지 않는다(로그인은 인증번호, 상태 맞추기는 그대로 둠).
 */
async function compareLocalKeyId(serverPrefix: string | undefined): Promise<KeyIdComparison> {
  if (!serverPrefix) return 'match';
  const stored = await readKeyId();
  if (stored.status === 'unreadable') return 'unknown';
  const local = stored.status === 'present' ? stored.keyId : await backfillLegacyKeyId();
  if (local === null) return 'match';
  return local.startsWith(serverPrefix) ? 'match' : 'mismatch';
}

/** 키 ID를 저장하기 전에 등록한 키: 공개키를 다시 읽어 키 ID를 계산하고 저장한다. 읽지 못하면 `null`. */
async function backfillLegacyKeyId(): Promise<string | null> {
  const publicKey = await biometricKey.readPublicKey();
  if (publicKey === null) return null;
  const keyId = await keyIdOf(publicKey).catch(() => null);
  if (keyId) await writeKeyId(keyId);
  return keyId;
}

/**
 * `stepUpRequired`: 등록 챌린지가 400 `STEP_UP_REQUIRED`(로그인 토큰 발급 뒤 300초 경과, 서버 5845f0f). 키를 만들기 전이라 정리할 것이 없다.
 * 호출자가 본인 확인(step-up)을 거친 뒤 다시 부른다.
 */
export type BiometricEnrollResult = 'enrolled' | 'cancelled' | 'lockedOut' | 'unavailable' | 'failed' | 'stepUpRequired';

/**
 * 생체 키 등록(로그인한 세션, 비밀번호 재입력 없음): ENROLL 챌린지 → 새 키 → 생체 프롬프트 안에서 소유 증명 JWS 서명 → 공개키 등록.
 * 서버 오류는 키를 지운 뒤 그대로 던진다. 성공하면 주인을 이 계정으로 적고 "등록됨"을 남기고 "재등록 대기"를 지운다.
 * 재등록도 같은 함수다(서버가 기존 공개키를 덮어써 DELETE가 먼저 필요 없다). 기기 비밀키는 인증번호 로그인 때 새로 발급돼
 * `completeLogin`이 이미 저장했으므로 새 값이 간다. 대상 계정(메시지 코드)이고 계정 구분값을 알 때만 진행한다(심층 방어, 서버도 TOTP를 거부).
 * 어떤 결과든 끝나면 상태(`biometric-status`)를 다시 계산한다. 해제와 겹치지 않게 큐로 직렬화한다.
 * 키 ID는 새 공개키(SPKI DER)에서 앱이 직접 계산해(SHA-256 hex) 주인 표식과 함께 저장하고, 서버 응답의 `keyId`가 있으면 같아야 한다
 * (다르면 등록 실패로 보고 로컬 키를 지운다). 저장한 키 ID는 서명 전·로그인 뒤 서버의 앞 8글자와 비교한다(`compareLocalKeyId`).
 * 시작할 때 이전 키 ID를 먼저 지우고, 새 키 ID를 저장하지 못하면 "등록됨"을 남기지 않는다(실패).
 */
export const enrollBiometric = (): Promise<BiometricEnrollResult> =>
  serialized(async () => {
    try {
      return await enrollWithNewKey();
    } finally {
      await refreshBiometricStatus();
    }
  });

async function enrollWithNewKey(): Promise<BiometricEnrollResult> {
  const { eligible, account } = getBiometricSession();
  if (eligible !== true || account === null) return 'failed';
  const deviceSecret = await loadDeviceSecret();
  // 등록 기기(OTP로 받은 비밀키)만 등록할 수 있다(서버 조건부 UPDATE).
  if (!deviceSecret) return 'failed';
  let challenge: BiometricChallenge;
  try {
    challenge = await biometricApi.requestEnrollChallenge();
  } catch (error) {
    if (isApiError(error) && error.code === 'STEP_UP_REQUIRED') return 'stepUpRequired';
    throw error;
  }

  // 이전 키 ID가 새 키와 섞이지 않게 먼저 지운다(키 생성이 같은 별칭을 교체한다).
  if (!(await writeKeyId(null))) return 'failed';
  let publicKey: string;
  let localKeyId: string;
  try {
    publicKey = (await biometricKey.createKey()).publicKeySpki;
    localKeyId = await keyIdOf(publicKey);
  } catch {
    await biometricKey.deleteKey().catch(() => undefined);
    return 'unavailable';
  }

  const signed = await signChallenge(challenge, 'ENROLL', translate('auth.biometricLogin.enrollPrompt'), translate('common.cancel'));
  if (signed.status !== 'signed') {
    await biometricKey.deleteKey().catch(() => undefined);
    return signed.status === 'invalidated' ? 'failed' : signed.status;
  }

  let serverKeyId: string | null;
  try {
    ({ keyId: serverKeyId } = await biometricApi.enroll({
      challengeId: challenge.challengeId,
      publicKey,
      jws: signed.jws,
      deviceSecret,
      platform: APP_PLATFORM,
    }));
  } catch (error) {
    await biometricKey.deleteKey().catch(() => undefined);
    throw error;
  }
  // 서버가 계산한 키 ID와 다르면 서버에 다른 공개키가 등록된 것이다: 이 키로는 확인할 수 없으니 실패로 보고 로컬을 정리한다.
  if ((serverKeyId !== null && serverKeyId !== localKeyId) || !(await writeKeyId(localKeyId))) {
    await clearLocalKey();
    return 'failed';
  }
  await writeOwner(account);
  await setMarker('enrolled', true);
  await setMarker('reenrollPending', false);
  await setMarker('foreignKeyPending', false);
  return 'enrolled';
}

/**
 * 끔(설정 토글, 재등록 안내의 [나중에]): 서버 등록을 지운 뒤(실패하면 그대로 던짐) 로컬 키·표식·주인을 지운다.
 * 서버를 먼저 지우는 이유: 서버에 등록이 남으면 로그인마다 `biometric` 블록이 오고, 다음 로그인 상태 맞추기가 다시 제안·안내를 띄운다.
 * 서버 해제가 실패하면 로컬은 그대로라(재등록 대기 유지) 다음 로그인에서 같은 안내가 다시 뜬다. 등록과 겹치지 않게 큐로 직렬화한다.
 */
export const disableBiometric = (): Promise<void> =>
  serialized(async () => {
    try {
      await disableNow();
    } finally {
      await refreshBiometricStatus();
    }
  });

async function disableNow(): Promise<void> {
  await biometricApi.remove();
  await wipeLocal();
}

/**
 * 로그인 직후 할 일: 없음, 등록 제안 시트, 재등록 안내 시트(키가 무효화된 사용자),
 * 다른 키 안내 시트(`foreignKey`: 서버에 등록된 키가 이 기기 키가 아님, "이 기기에서 등록하지 않은 생체 키가 있어요").
 */
export type BiometricFollowUp = 'none' | 'offer' | 'reenroll' | 'foreignKey';

/** 다른 키 안내가 끝나지 않음(표식): 안내할 수 있으면 다시 안내하고, 생체를 쓸 수 없으면 끈다(서버 해제 성공 때 표식도 지워진다). */
async function foreignKeyFollowUp(): Promise<BiometricFollowUp> {
  if (await biometricKey.isAvailable()) return 'foreignKey';
  await disableNow().catch(() => undefined);
  return 'none';
}

/**
 * 로그인 완료 응답의 서버 상태(`biometricEnrolled`, 로그인 유형)와 이 세션 계정(`account`, 아이디 해시)에 로컬 키를 맞추고 다음 할 일을 고른다.
 * - 다른 계정이 남긴 키·표식(주인 해시 불일치): 기기당 한 계정이므로 모두 지우고 처음부터 본다(이전 계정의 재등록 안내·상태가 보이지 않게).
 *   서버도 다른 계정이 기기를 넘겨받으면 이전 계정의 생체 등록과 deviceSecret을 비운다(서버 세션 확인).
 * - 주인 표식이 없는 이전 버전의 흔적: 서버가 이 계정 등록을 인정하면(`enrolled`) 이 계정 것으로 적고, 아니면 지운다.
 * - TOTP 계정(또는 계정을 모름): 생체 로그인 대상이 아니다. 로컬 흔적을 모두 지운다.
 * - 서버·로컬 모두 등록인데 서버 키 ID(완료 응답 `biometricKeyId`, 앞 8글자)가 로컬 키 ID와 다름: "다른 키 대기" 표식을 **먼저** 남기고
 *   로컬 키를 지운 뒤 다른 키 안내. 표식이 있는 동안은 로그인마다 같은 안내를 다시 띄운다("다시 보지 않기"보다 우선, 앱이 중간에 끝나도
 *   경고가 사라지지 않게). [나중에]·닫음은 아무것도 지우지 않고(2026-12-06 결정 B: 다른 기기 키를 닫기로 해제하지 않음), [다시 등록하기]는 등록(서버 덮어쓰기, 본인 확인 규칙 그대로)이며 성공하면 표식을 지운다.
 *   서버가 이미 등록을 지웠으면(`biometricEnrolled` false) 표식만 지운다. 비교할 값이 없거나 로컬 키 ID를 읽지 못하면 아래 기존 규칙.
 * - 서버·로컬 모두 등록: 그대로(OS 잠금 뒤 OTP 재로그인도 여기: 키를 유지했으므로 재등록 없음).
 * - 어긋남(서버가 지움: 기기 교체·관리자 초기화, 또는 로컬 키 유실): 로컬 키를 지우고 재등록 대기면 재등록 안내, 아니면 제안.
 *   서버 `biometricEnrolled`가 `true`여도 로컬 키가 없거나 재등록 대기면 앱 판단(재등록 안내)을 우선한다.
 * - 재등록 대기인데 지금 생체를 쓸 수 없으면(지문·얼굴을 모두 지움, OS 잠금) 안내할 수 없으므로 끈다(서버 해제 + 표식 삭제,
 *   은행 앱처럼 자동으로 끄고 사용자가 설정에서 다시 켠다). 두지 않으면 서버 등록이 남아 로그인마다 `biometric` 블록이 온다.
 * - 그 밖에 생체를 지금 쓸 수 없으면 아무것도 하지 않는다.
 */
export const reconcileBiometric = (state: Authenticated['biometric'], account: string | null): Promise<BiometricFollowUp> =>
  serialized(() => reconcileNow(state, account));

async function reconcileNow({ eligible, enrolled, keyId }: Authenticated['biometric'], account: string | null): Promise<BiometricFollowUp> {
  if (!eligible || account === null) {
    await wipeLocal();
    return 'none';
  }
  await adoptOrWipeOtherAccount(account, enrolled);

  const [hasEnrolledMarker, hasKey, reenrollPending, foreignKeyPending] = await Promise.all([
    hasMarker('enrolled'),
    biometricKey.hasKey().catch(() => false),
    hasMarker('reenrollPending'),
    hasMarker('foreignKeyPending'),
  ]);
  if (foreignKeyPending) {
    if (enrolled) {
      if (hasEnrolledMarker || hasKey) await clearLocalKey();
      return foreignKeyFollowUp();
    }
    await setMarker('foreignKeyPending', false);
  }
  if (enrolled && hasEnrolledMarker && hasKey) {
    if ((await compareLocalKeyId(keyId)) !== 'mismatch') return 'none';
    await setMarker('foreignKeyPending', true);
    await clearLocalKey();
    return foreignKeyFollowUp();
  }
  if (hasEnrolledMarker || hasKey) await clearLocalKey();

  const available = await biometricKey.isAvailable();
  if (reenrollPending) {
    if (available) return 'reenroll';
    await disableNow().catch(() => undefined);
    return 'none';
  }
  if (!available) return 'none';
  return isBiometricOfferDeclined(account) ? 'none' : 'offer';
}

/** 로컬 흔적의 주인을 이 계정으로 맞춘다: 다른 계정 것이면 지우고, 주인이 없는 이전 버전 흔적은 서버가 인정할 때만 이 계정 것으로 적는다. */
async function adoptOrWipeOtherAccount(account: string, serverEnrolled: boolean): Promise<void> {
  const owner = await readOwner();
  if (owner === account) return;
  if (owner !== null) {
    await wipeLocal();
    return;
  }
  const [hasEnrolledMarker, hasKey, reenrollPending, foreignKeyPending] = await Promise.all([
    hasMarker('enrolled'),
    biometricKey.hasKey().catch(() => false),
    hasMarker('reenrollPending'),
    hasMarker('foreignKeyPending'),
  ]);
  if (!hasEnrolledMarker && !hasKey && !reenrollPending && !foreignKeyPending) return;
  if (serverEnrolled) await writeOwner(account);
  else await wipeLocal();
}

/** 이 계정이 등록 제안에서 "다시 보지 않기"를 골랐는가(기기에 계정 해시로 저장해 다른 계정에는 적용되지 않음. 설정에서 직접 켤 수는 있다). */
const isBiometricOfferDeclined = (account: string) => storage.getString(STORAGE_KEYS.biometricOfferDeclined) === account;

/** 지금 세션 계정의 "다시 보지 않기"를 기록한다(계정을 모르면 기록하지 않는다: 다음 로그인에 다시 제안). */
export function declineBiometricOffer() {
  const { account } = getBiometricSession();
  if (account) storage.setString(STORAGE_KEYS.biometricOfferDeclined, account);
}
