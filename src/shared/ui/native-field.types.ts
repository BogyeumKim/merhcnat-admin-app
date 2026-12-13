import type { TextInputProps } from '@expo/ui';
import type { ReactElement } from 'react';

export type NativeFieldProps = TextInputProps & {
  /** 필드의 접근성 이름. 보이는 라벨은 별도 요소이며, 필드에 placeholder가 없을 수도 있다. */
  accessibilityLabel?: string;
  /** 필드 끝의 컨트롤 (예: 비밀번호 표시/숨김). `@expo/ui` 요소. */
  trailing?: ReactElement;
};
