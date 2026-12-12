/**
 * 화면 셸의 좌우 패딩(순수 계산, React·기기 분기 없음. `node --test`가 직접 불러온다: `scripts/check-layout.mjs`).
 * 최대 폭 `maxWidth`(좌우 여백 포함)인 콘텐츠 상자를 *화면* 가운데에 두되, 어느 쪽 safe area에도 들어가지 않게 민다.
 * - 남는 폭(`spare`)이 있으면 작은 인셋 쪽에 최대 `|left - right|`만큼 더해 양쪽을 맞춘다: 한쪽에만 띠가 있는 펼친 iPhone Duo(left 0·right 84)에서
 *   가운데 정렬 콘텐츠가 반대쪽으로 쏠리지 않는다.
 * - 콘텐츠가 창을 채우면(`spare` 0) 인셋 그대로: 접힌 Duo에서 빈 쪽 84pt를 버리지 않는다(양쪽 큰 값을 쓰면 본문이 약 298pt로 줄어 단어가 쪼개졌다).
 * CSS `padding-left: max(env(safe-area-inset-left), …)`와 같은 생각: 인셋은 최소값이고, 가운데 정렬 여유가 있을 때만 더 민다.
 */
export function sidePadding(width: number, left: number, right: number, maxWidth: number) {
  const spare = Math.max(0, width - left - right - maxWidth);
  return {
    paddingLeft: Math.max(left, Math.min(right, left + spare)),
    paddingRight: Math.max(right, Math.min(left, right + spare)),
  };
}
