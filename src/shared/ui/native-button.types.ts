import type { ReactElement } from 'react';

import type { EqualHeightSlot } from './equal-heights.types';

export type NativeButtonVariant = 'filled' | 'secondary' | 'tonal' | 'text';

export type NativeButtonProps = {
  label: string;
  onPress: () => void;
  /**
   * 역할: `filled` 주 행동(action 빨강, 화면에 하나), `secondary` 주가 아닌 긍정 행동(옅은 빨강 tonal: 다시 시도 등),
   * `tonal` 취소·닫기·나중에(옅은 회색 pill), `text` 키보드 위 폼 footer의 보조 동작(중립 회색 글자, 2026-12-06).
   */
  variant?: NativeButtonVariant;
  disabled?: boolean;
  /**
   * 요청 진행 중: 라벨 자리에 네이티브 스피너를 보이고(버튼 크기·색 유지) 눌러도 아무 일도 하지 않는다.
   * 연타 방지의 동기 잠금은 여전히 `useRunOnce`가 맡는다(`loading`은 다시 렌더된 뒤에야 반영된다).
   */
  loading?: boolean;
  /** 라벨 앞 아이콘/마크(`@expo/ui` 요소, 장식용). 접근성 이름은 라벨(또는 `accessibilityLabel`)이 맡는다. */
  leading?: ReactElement;
  /** 보이는 라벨보다 구체적인 접근성 이름("카카오톡으로 고객센터 상담하기"). */
  accessibilityLabel?: string;
  testID?: string;
  /** 나란한 버튼 높이 맞춤. `useEqualHeights().slot(i)` 값을 그대로 넘긴다. */
  equalHeight?: EqualHeightSlot;
};
