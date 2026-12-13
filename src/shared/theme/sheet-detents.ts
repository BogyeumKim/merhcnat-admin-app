import type { SheetDetents } from './sheet-detents.types';

/** 플랫폼 중립 폴백(Android와 같은 값). iOS/Android는 각자 파일이 쓰인다. */
export const SHEET_DETENTS: SheetDetents = {
  verify: [0.72],
  help: [1],
  choice: [0.72],
  code: [1],
};
