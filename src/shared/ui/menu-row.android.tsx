import { Column, Icon, Row } from '@expo/ui';
import { DropdownMenu, DropdownMenuItem, Text } from '@expo/ui/jetpack-compose';
import { useState } from 'react';

import { useNativeColors } from '@/shared/theme';

import { icons } from './icons';
import { LIST_ROW_GAP, LIST_ROW_INSET, LIST_ROW_PADDING } from './list-row-metrics';
import type { MenuRowProps } from './menu-row.types';
import { WORD_LINE_BREAK } from './native-text-style';
import { pressableA11y } from './pressable-a11y';

const ITEM_TEXT = { lineBreak: WORD_LINE_BREAK } as const;
const CHECK = 20;

/**
 * Android: Material 3 노출형 메뉴 대신 목록 행 + `DropdownMenu`(M3 설정 표준: 행 전체가 눌리고 현재 값은 보조 텍스트, 누르면 행에 붙은 메뉴).
 * universal `Picker`(ExposedDropdownMenuBox)는 칸 폭의 채운 입력란이라 다른 설정 행과 모양이 달랐다(펼친 Fold 실측).
 * 메뉴는 행 끝 표시(값 쪽)에 붙는다: 행 전체를 기준점으로 두면 행 왼쪽 시작점에 붙어 열렸다(펼친 Fold 실측). `@expo/ui` 58.0.29 `DropdownMenu`에는
 * Compose `offset`·정렬 옵션이 없어(`DropdownMenuPopup`의 `anchorPosition`도 위·아래·옆 방향만) 기준점 위치로 맞춘다.
 * 메뉴 배경은 카드 색, 고른 항목 끝에 체크 아이콘. 고르면 메뉴를 닫고 값을 알린다. 스크린 리더는 행을 "언어, 한국어"로 읽는다.
 */
export function MenuRow({ label, value, options, selected, onSelect, testID, children, accessory }: MenuRowProps) {
  const colors = useNativeColors();
  const [expanded, setExpanded] = useState(false);

  return (
    // 누름은 바깥 층, 여백은 안쪽 층: 한 층이면 리플이 여백 안쪽에만 그려진다(`PressableRow`와 같은 이유).
    <Column testID={testID} onPress={() => setExpanded(true)} modifiers={pressableA11y(label, value)} style={{ width: '100%' }}>
      <Row
        alignment="center"
        spacing={LIST_ROW_GAP}
        style={{ width: '100%', paddingVertical: LIST_ROW_PADDING, paddingHorizontal: LIST_ROW_INSET }}>
      {children}
      {/* 메뉴의 기준점은 행 끝 표시(▾): Compose가 메뉴를 기준점 시작에 맞추려다 창을 넘으면 끝에 맞춰, 메뉴가 값 바로 아래(공간이 없으면 위)에 열린다. */}
      <DropdownMenu expanded={expanded} onDismissRequest={() => setExpanded(false)} color={colors.card}>
        <DropdownMenu.Trigger>{accessory}</DropdownMenu.Trigger>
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
      </Row>
    </Column>
  );
}
