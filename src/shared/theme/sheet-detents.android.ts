import type { SheetDetents } from './sheet-detents.types';

/** Android: 부분 높이에서는 하단 footer가 화면 밖에 놓여, footer가 있는 도움말·코드 단계는 전체 높이(`[1]`). */
export const SHEET_DETENTS: SheetDetents = {
  verify: [0.72],
  help: [1],
  choice: [0.72],
  code: [1],
};
