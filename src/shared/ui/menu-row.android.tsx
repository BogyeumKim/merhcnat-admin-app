import { Icon, Row } from '@expo/ui';
import { DropdownMenu, DropdownMenuItem, Text } from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { useState } from 'react';

import { useNativeColors } from '@/shared/theme';

import { icons } from './icons';
import { LIST_ROW_GAP, LIST_ROW_PADDING } from './list-row-metrics';
import type { MenuRowProps } from './menu-row.types';
import { WORD_LINE_BREAK } from './native-text-style';
import { pressableA11y } from './pressable-a11y';

const FILL = [fillMaxWidth()];
const ITEM_TEXT = { lineBreak: WORD_LINE_BREAK } as const;
const CHECK = 20;

/**
 * Android: Material 3 노출형 메뉴 대신 목록 행 + `DropdownMenu`(M3 설정 표준: 행 전체가 눌리고 현재 값은 보조 텍스트, 누르면 행에 붙은 메뉴).
 * universal `Picker`(ExposedDropdownMenuBox)는 칸 폭의 채운 입력란이라 다른 설정 행과 모양이 달랐다(펼친 Fold 실측).
 * 메뉴 배경은 카드 색, 고른 항목 끝에 체크 아이콘. 고르면 메뉴를 닫고 값을 알린다. 스크린 리더는 행을 "언어, 한국어"로 읽는다.
 */
export function MenuRow({ label, value, options, selected, onSelect, testID, children }: MenuRowProps) {
  const colors = useNativeColors();
  const [expanded, setExpanded] = useState(false);

  return (
    <DropdownMenu expanded={expanded} onDismissRequest={() => setExpanded(false)} color={colors.card} modifiers={FILL}>
      <DropdownMenu.Trigger>
        <Row
          testID={testID}
          alignment="center"
          spacing={LIST_ROW_GAP}
          onPress={() => setExpanded(true)}
          modifiers={pressableA11y(label, value)}
          style={{ width: '100%', paddingVertical: LIST_ROW_PADDING }}>
          {children}
        </Row>
      </DropdownMenu.Trigger>
      <DropdownMenu.Items>
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            elementColors={{ textColor: colors.text, trailingIconColor: colors.action }}
            onClick={() => {
              setExpanded(false);
              onSelect(option.value);
            }}>
            <DropdownMenuItem.Text>
              <Text style={ITEM_TEXT}>{option.label}</Text>
            </DropdownMenuItem.Text>
            {option.value === selected ? (
              <DropdownMenuItem.TrailingIcon>
                <Icon name={icons.selected} size={CHECK} color={colors.action} />
              </DropdownMenuItem.TrailingIcon>
            ) : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenu.Items>
    </DropdownMenu>
  );
}
