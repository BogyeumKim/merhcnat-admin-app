import type { Capabilities } from '@/features/auth';

/**
 * 홈이 보여주는 범위의 종류. 홈은 언제나 계정 전체를 보여주고, 화면 틀은 모든 계정이 같다. 달라지는 것은 문구뿐이다:
 * - `single`: 가맹점 하나(상단에 상호 + 아이디).
 * - `all`: 여러 가맹점(상단에 "전체 가맹점" + 수, 최근 거래 행 앞에 가맹점 이름).
 * 분기는 여기 한 곳이다. 가맹점 정보를 목록으로 여는 계정(`storeInfo: 'list'`)이 곧 여러 가맹점 계정이다.
 */
export type HomeScope = 'single' | 'all';

export function homeScopeOf(capabilities: Capabilities): HomeScope {
  return capabilities.storeInfo === 'list' ? 'all' : 'single';
}
