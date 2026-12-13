/**
 * JWS compact(ES256, RFC 7515/7518/7519) 조립용 순수 함수. 의존성이 없어 Node에서 바로 검증할 수 있다(`node scripts/check-jws.mjs`).
 * 서명 자체는 하드웨어 키가 한다(`biometric-key.ts`): 여기서는 서명할 입력을 만들고 DER 서명을 JWS 형식으로 바꾼다.
 * 값(서명·claims)은 로그로 남기지 않는다.
 */

/**
 * 서버가 서명을 요청할 때 보내는 `aud`(받는 API)·`azp`(이 앱) 기대값(서버 main 78128e4). 다른 값이면 서명하지 않는다:
 * 다른 서비스·앱용 challenge에 이 기기 키로 서명해 주지 않기 위해서다.
 */
export const CHALLENGE_AUDIENCE = 'merchant-api';
export const CHALLENGE_AUTHORIZED_PARTY = 'korpay-merchant-app';

/** 서명해도 되는 challenge인가: 용도(`purpose`)와 `aud`·`azp`가 모두 기대값이어야 한다. */
export const isSignableChallenge = (claims: { purpose: string; aud: string; azp: string }, purpose: string): boolean =>
  claims.purpose === purpose && claims.aud === CHALLENGE_AUDIENCE && claims.azp === CHALLENGE_AUTHORIZED_PARTY;

/** 바이트 → base64url(패딩 없음, RFC 4648 §5). 전역 `btoa`(Hermes·Node 내장)를 쓴다. */
export function base64UrlEncode(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64 또는 base64url(패딩 유무 무관) → 바이트. 형식이 틀리면 예외. 전역 `atob`(Hermes·Node 내장)를 쓴다. */
export function base64Decode(text: string): Uint8Array {
  const normalized = text.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  // atob은 공백을 무시하는 등 느슨하므로 기존 형식 검사를 먼저 한다.
  if (/[^A-Za-z0-9+/]/.test(normalized) || normalized.length % 4 === 1) throw new Error('Invalid base64');
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** base64(라이브러리 출력) → base64url(서버 형식). 공개키 SPKI DER처럼 내용은 그대로 두고 인코딩만 바꾼다. */
export const toBase64Url = (base64: string): string => base64UrlEncode(base64Decode(base64));

const utf8 = (text: string) => new TextEncoder().encode(text);

/** JWS 서명 입력: `base64url(header) . base64url(claims)`(UTF-8 JSON). 하드웨어 키가 이 문자열(UTF-8)을 SHA-256 ECDSA로 서명한다. */
export function jwsSigningInput(header: Record<string, unknown>, claims: Record<string, unknown>): string {
  return `${base64UrlEncode(utf8(JSON.stringify(header)))}.${base64UrlEncode(utf8(JSON.stringify(claims)))}`;
}

/** DER 길이 필드를 읽는다(짧은 형식과 1바이트 긴 형식만: P-256 서명은 최대 72바이트). */
function readLength(der: Uint8Array, offset: number): { length: number; next: number } {
  const first = der[offset];
  if (first === undefined) throw new Error('Invalid DER signature');
  if (first < 0x80) return { length: first, next: offset + 1 };
  const second = der[offset + 1];
  if (first !== 0x81 || second === undefined) throw new Error('Invalid DER signature');
  return { length: second, next: offset + 2 };
}

/** DER INTEGER 하나를 읽어 부호용 앞 0을 떼고 `size` 바이트로 왼쪽을 0으로 채운다. */
function readInteger(der: Uint8Array, offset: number, size: number): { value: Uint8Array; next: number } {
  if (der[offset] !== 0x02) throw new Error('Invalid DER signature');
  const { length, next } = readLength(der, offset + 1);
  let start = next;
  const end = next + length;
  if (end > der.length) throw new Error('Invalid DER signature');
  while (start < end - 1 && der[start] === 0) start += 1;
  const digits = der.subarray(start, end);
  if (digits.length > size) throw new Error('Invalid DER signature');
  const value = new Uint8Array(size);
  value.set(digits, size - digits.length);
  return { value, next: end };
}

/**
 * ECDSA 서명 DER(`SEQUENCE { INTEGER r, INTEGER s }`, iOS `ecdsaSignatureMessageX962SHA256`·Android `SHA256withECDSA` 출력)
 * → JWS ES256 서명(r ‖ s, 각 32바이트 big-endian, RFC 7518 §3.4).
 */
export function derToJoseSignature(der: Uint8Array, size = 32): Uint8Array {
  if (der[0] !== 0x30) throw new Error('Invalid DER signature');
  const { length, next } = readLength(der, 1);
  if (next + length !== der.length) throw new Error('Invalid DER signature');
  const r = readInteger(der, next, size);
  const s = readInteger(der, r.next, size);
  if (s.next !== der.length) throw new Error('Invalid DER signature');
  const raw = new Uint8Array(size * 2);
  raw.set(r.value, 0);
  raw.set(s.value, size);
  return raw;
}

/** 서명 입력 + DER 서명(base64) → JWS compact 문자열. */
export function assembleJws(signingInput: string, derSignatureBase64: string): string {
  return `${signingInput}.${base64UrlEncode(derToJoseSignature(base64Decode(derSignatureBase64)))}`;
}
