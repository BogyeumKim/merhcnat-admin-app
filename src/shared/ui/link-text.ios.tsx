import { Column, Text } from '@expo/ui';
import { Button } from '@expo/ui/swift-ui';
import { buttonStyle, font, underline } from '@expo/ui/swift-ui/modifiers';

import { useNativeColors } from '@/shared/theme';

import { LINK_TOUCH_PADDING, type LinkTextProps } from './link-text.types';

const TOUCH_TARGET = { paddingVertical: LINK_TOUCH_PADDING } as const;

const SUBHEAD = font({ textStyle: 'subheadline' });
const SUBHEAD_STRONG = font({ textStyle: 'subheadline', weight: 'semibold' });
const UNDERLINE = underline({ isActive: true, pattern: 'solid' });
const PLAIN = [buttonStyle('plain')];

/** 밑줄 텍스트 링크 (iOS): SwiftUI `Button` + plain(누르는 동안 흐려짐), `underline`, Dynamic Type 크기, 44pt 높이 터치 영역. */
export function LinkText({ children, onPress, testID, tone = 'quiet', strong = false }: LinkTextProps) {
  const colors = useNativeColors();

  return (
    <Button testID={testID} onPress={onPress} modifiers={PLAIN}>
      <Column style={TOUCH_TARGET}>
        <Text modifiers={[strong ? SUBHEAD_STRONG : SUBHEAD, UNDERLINE]} textStyle={{ color: strong || tone === 'strong' ? colors.text : colors.secondaryText }}>
          {children}
        </Text>
      </Column>
    </Button>
  );
}
