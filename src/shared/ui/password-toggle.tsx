import { useInlineIconSize, useNativeColors } from '@/shared/theme';

import { IconButton } from './icon-button';
import { icons } from './icons';
import type { PasswordToggleProps } from './password-toggle.types';

/** 비밀번호 표시/숨김 아이콘. 44 터치 영역과 접근성은 `IconButton`이 만든다. */
export function PasswordToggle({ revealed, label, onPress }: PasswordToggleProps) {
  const colors = useNativeColors();
  const size = useInlineIconSize(24);

  return (
    <IconButton
      icon={revealed ? icons.passwordHide : icons.passwordShow}
      label={label}
      onPress={onPress}
      testID="password-toggle"
      size={size}
      color={colors.secondaryText}
    />
  );
}
