import { useInlineIconSize, useNativeColors } from '@/shared/theme';

import { IconButton } from './icon-button';
import { icons } from './icons';

type ClearButtonProps = { label: string; onPress: () => void; testID?: string };

/**
 * 필드 끝의 "지우기" 컨트롤: 모든 플랫폼 텍스트 필드가 쓰는 채워진 원 안의 X 아이콘 하나
 */
export function ClearButton({ label, onPress, testID }: ClearButtonProps) {
  const colors = useNativeColors();
  const size = useInlineIconSize(20);

  return <IconButton icon={icons.clear} label={label} onPress={onPress} testID={testID} size={size} color={colors.fieldBorder} />;
}
