import { Row } from '@expo/ui';
import { Menu, Picker, Text } from '@expo/ui/swift-ui';
import {
  accessibilityLabel,
  accessibilityValue,
  buttonStyle,
  contentShape,
  frame,
  menuIndicator,
  menuStyle,
  pickerStyle,
  shapes,
  tag,
} from '@expo/ui/swift-ui/modifiers';

import { LIST_ROW_GAP, LIST_ROW_INSET, LIST_ROW_PADDING } from './list-row-metrics';
import type { MenuRowProps } from './menu-row.types';

/** 라벨 행이 받은 폭을 다 채우고, 투명한 빈 곳(라벨과 값 사이)까지 탭을 받는다. */
const ROW_LABEL = [frame({ maxWidth: Infinity, alignment: 'leading' }), contentShape(shapes.rectangle())];
const INLINE = [pickerStyle('inline')];
/**
 * 라벨을 꾸밈 없는 버튼 하나로 그린다(`@expo/ui` 문서의 "menu's own label as the entire trigger" 조합).
 * 기본(automatic) 메뉴 스타일은 iOS 26에서 메뉴가 라벨에서 자라 나오는 전환을 쓰며 열려 있는 동안 라벨을 숨겨, 언어 행이 빈 행처럼 보였다
 * (펼친 Duo 캡처, 2026-12-04. 원인 추정: 기기에서 이 조합으로 남는지 확인 필요).
 */
const PLAIN_TRIGGER = [menuStyle('button'), buttonStyle('plain'), menuIndicator('hidden')];

/**
 * iOS: SwiftUI `Menu`의 라벨이 행 전체다(누르면 행 위에 시스템 메뉴가 뜬다, iOS 설정·HIG "pull-down/pop-up button" 패턴).
 * 항목은 inline `Picker`라 고른 항목에 시스템 체크 표시가 붙는다. VoiceOver는 "언어, 한국어, 팝업 버튼"으로 읽는다.
 * 라벨 행은 universal `Row`지만 `Menu`(SwiftUI 컨테이너) 아래라 퍼센트 폭이 풀리지 않으므로 `frame(maxWidth: .infinity)`로 채운다.
 */
export function MenuRow({ label, value, options, selected, onSelect, testID, children, accessory }: MenuRowProps) {
  return (
    <Menu
      testID={testID}
      modifiers={[...PLAIN_TRIGGER, accessibilityLabel(label), accessibilityValue(value)]}
      label={
        <Row alignment="center" spacing={LIST_ROW_GAP} modifiers={ROW_LABEL} style={{ paddingVertical: LIST_ROW_PADDING, paddingHorizontal: LIST_ROW_INSET }}>
          {children}
          {accessory}
        </Row>
      }>
      <Picker selection={selected} onSelectionChange={(next) => onSelect(String(next))} modifiers={INLINE}>
        {options.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
    </Menu>
  );
}
