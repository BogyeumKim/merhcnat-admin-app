import { env } from './env';

/** 서버가 세션을 끝내기까지의 비활동 시간(분)(API 호출이 없으면 서버 세션이 만료됨, 2026-11 단일 세션 계약). 로그아웃 안내에 표시된다. */
export const SESSION_IDLE_MINUTES = 15;

/** 토큰 절대 수명(시간). 값은 서버가 정한다(서버 46d18ae). 401 `TOKEN_EXPIRED` 로그아웃 안내에 표시된다. */
export const SESSION_MAX_HOURS = 12;

/**
 * 포그라운드 복귀 시 로컬 로그아웃 기준(ms): 마지막 활동 후 이만큼 지났으면 서버도 이미 세션을 끝냈다.
 * 개발 빌드만 `EXPO_PUBLIC_DEV_IDLE_SECONDS`로 줄일 수 있다(`env.ts`, 릴리스는 항상 15분).
 */
export const SESSION_IDLE_MS = env.devIdleSeconds !== undefined ? env.devIdleSeconds * 1000 : SESSION_IDLE_MINUTES * 60 * 1000;
