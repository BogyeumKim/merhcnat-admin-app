import type { EqualHeightSlot, EqualHeights } from './equal-heights.types';
import { FILL_ROW } from './fill-row';

const SLOT: EqualHeightSlot = { surface: undefined, content: undefined };
const NONE: EqualHeights = { cellModifiers: FILL_ROW, slot: () => SLOT };

/**
 * 한 줄에 나란한 짝(버튼 [카카오톡][전화]. 카드·칸 `surface`/`content`는 백업 `legacy-expo-ui` 홈만 쓴다)의 높이를 같게 맞춘다: 짧은 쪽이 긴 쪽 높이까지 늘어난다.
 * 한쪽 문구만 두 줄이 되어도(영어, 큰 글꼴, 좁은 칸) 짝의 높이가 어긋나지 않게 한다.
 * - 버튼: `<FitRow><Column modifiers={cellModifiers}><NativeButton equalHeight={slot(0)} …/></Column>…</FitRow>`(한 줄에 안 들어가면 쌓임)
 * - 카드·칸: 면 `Column modifiers={slot(i).surface}`(패딩·배경) 안에 내용 `Column modifiers={slot(i).content}` 한 겹.
 * 이 기본 파일은 플랫폼 중립 폴백이다(iOS/Android는 각자 파일이 쓰인다).
 */
export function useEqualHeights(): EqualHeights {
  return NONE;
}
