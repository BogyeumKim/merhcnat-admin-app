import { Column, RNHostView } from '@expo/ui';
import { Image } from 'expo-image';
import { View } from 'react-native';

import { radius, useNativeColors } from '@/shared/theme';

import { colorIcons, MONO_ICONS, type ColorIconName } from './color-icons';

/** 목록 행 앞 타일(설정·할 일·상단 이름표). */
export const ICON_BADGE = 36;

type IconBadgeProps = { icon: ColorIconName; size?: number; onWash?: boolean };

/**
 * 둥근 아이콘 타일: 여러 색 그림 + 늘 같은 무채색 바탕(토스·SOL 전체 메뉴). 색은 그림이 맡는다. `onWash`는 카드 밖(공지 배너의 색 면, 홈 상단 canvas) 위의 흰 타일.
 * 장식이라 뜻은 옆 글자가 전한다(스크린 리더에서 숨긴다).
 */
export function IconBadge({ icon, size = ICON_BADGE, onWash = false }: IconBadgeProps) {
  const colors = useNativeColors();
  const image = Math.round(size * 0.62);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: size > ICON_BADGE ? radius.lg : radius.md,
        borderCurve: 'continuous',
        backgroundColor: onWash ? colors.card : colors.tonal,
      }}>
      <Image
        source={colorIcons[icon]}
        contentFit="contain"
        tintColor={MONO_ICONS.has(icon) ? colors.secondaryText : undefined}
        style={{ width: image, height: image }}
      />
    </View>
  );
}

/** `@expo/ui` 트리(설정 행, 로그인 도움말)에 넣는 `IconBadge`. 크기를 명시해야 `matchContents`가 0으로 줄지 않는다(`BrandLogoHost`와 같음). */
export function IconBadgeHost({ size = ICON_BADGE, ...props }: IconBadgeProps) {
  return (
    <Column style={{ width: size, height: size }}>
      <RNHostView matchContents>
        <IconBadge size={size} {...props} />
      </RNHostView>
    </Column>
  );
}
