import { Row } from '@expo/ui';

import type { MenuRowProps } from './menu-row.types';

/**
 * 행 전체를 누르면 선택 메뉴가 열리는 목록 행(설정 > 언어). 플랫폼 파일이 네이티브 메뉴를 붙인다:
 * iOS `menu-row.ios.tsx`(SwiftUI `Menu` + inline `Picker`, 시스템 체크 표시), Android `menu-row.android.tsx`(Material 3 `DropdownMenu`).
 * 이 기본 파일은 플랫폼 중립 폴백(대상 플랫폼이 iOS/Android뿐이라 쓰이지 않는다): 행만 그린다.
 */
export function MenuRow({ children, accessory, testID }: MenuRowProps) {
  return (
    <Row testID={testID} alignment="center" style={{ width: '100%' }}>
      {children}
      {accessory}
    </Row>
  );
}
