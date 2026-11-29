/**
 * 로그인 계정 유형(서버 로그인 응답 `userType`, 레거시 `USR_TYPE`). 값과 이름은 서버의 권한 범위 정의
 * (계정이 어느 컬럼으로 가맹점을 보는지)를 따른다. 숫자가 등장하는 곳은 여기뿐이다.
 * 정의와 근거: `docs/architecture/user-types.md`.
 */
export const UserType = {
  /** 사업자번호 묶음: 같은 `CO_NO`의 가맹점들 */
  CoNo: 0,
  /** 가맹점: 자기 `MID` 하나 */
  Mid: 1,
  /** 가맹점 그룹: 같은 `GID`의 가맹점들 */
  Gid: 2,
  /** 딜러: `L3_VID`가 자기 VID인 가맹점들 */
  L3Vid: 3,
  /** 대리점: `L2_VID`가 자기 VID인 가맹점들 */
  L2Vid: 4,
  /** 총판: `L1_VID`가 자기 VID인 가맹점들 */
  L1Vid: 5,
  /** VID 그룹: 그룹에 속한 총판(`L1_VID`)들의 가맹점들 */
  Vgrp: 9,
} as const;

export type UserType = (typeof UserType)[keyof typeof UserType];

const USER_TYPE_VALUES: readonly number[] = Object.values(UserType);

export function isUserType(value: unknown): value is UserType {
  return typeof value === 'number' && USER_TYPE_VALUES.includes(value);
}

/**
 * 로그인 응답 값을 경계에서 한 번만 파싱한다. 숫자와 숫자 문자열을 받는다(레거시 API가
 * 둘 다 보냈음). 서버는 `SUCCESS`에 위 값만 보내고 그 밖의 계정은 로그인에서 막지만(`LOGIN_NOT_ALLOWED`),
 * 집합 밖의 값이 오면 `null`이며 "가장 가까운 유형"으로 보정하지 않는다. `0`도 유효한 유형이므로
 * 호출자는 truthiness가 아니라 `null`과 비교해야 한다.
 */
export function parseUserType(raw: unknown): UserType | null {
  const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
  return isUserType(value) ? value : null;
}
