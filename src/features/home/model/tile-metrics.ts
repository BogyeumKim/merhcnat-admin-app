/**
 * 요약 타일 두 개를 나란히 둘 최소 칸 폭(dp, 글꼴 배율 1 기준). 반 폭 타일 안에 금액(`figure` 20 굵게) 한 줄이 들어가야 한다.
 * Android(Roboto, 이 기본 파일) 실측: "₩128,430,000" 127dp, "128,430,000원" 129dp(Medium Phone API 35).
 * 타일 글 폭 = (칸 폭 − 좌우 여백 32 − 타일 간격 12) / 2 − 타일 안 여백 40 ≥ 9자리 금액 + 여유 4 → 390.
 * 10자리(10억 원) 이상은 보장하지 않는다(`docs/pending-decisions.md`).
 */
export const TILE_ROW_MIN_WIDTH = 390;
