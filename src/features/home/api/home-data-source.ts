import { fetchHomeSummary } from './home-api';
import { dummyHomeSummary } from '../model/home-dummy';
import type { HomeSummary } from '../model/schemas';

/**
 * 홈 수치의 출처. 이 스위치 하나로 홈 전체가 바뀐다.
 * - `dummy`: 서버 없이 더미 한 벌(`model/home-dummy.ts`). 카드끼리 숫자가 맞는다. 실제 API 연결 전까지의 기본값(2026-12-04 사용자 결정).
 * - `server`: `GET /api/home/summary`(`fetchHomeSummary`, 개발 빌드의 `EXPO_PUBLIC_API_MOCK=1`이면 같은 더미).
 * 서버 계약 전 카드(이번 주 정산·지급 보류·매출 리포트)는 출처와 상관없이 더미다(`model/dashboard-preview.ts`).
 * 릴리스 전 확인 목록: `server`로 바꾸고 `model/home-dummy.ts`를 지운다(`docs/architecture/home-menu.md`).
 */
export type HomeDataSource = 'dummy' | 'server';

export const HOME_DATA_SOURCE: HomeDataSource = 'dummy';

const LOADERS: Record<HomeDataSource, () => Promise<HomeSummary>> = {
  dummy: async () => dummyHomeSummary(Date.now()),
  server: fetchHomeSummary,
};

/** 홈 요약 수치(쿼리 함수). 출처는 `HOME_DATA_SOURCE`가 정한다. */
export const loadHomeSummary = () => LOADERS[HOME_DATA_SOURCE]();
