import { Column, RNHostView } from '@expo/ui';
import { Image } from 'expo-image';
import { View } from 'react-native';

import { IconTile } from '@/shared/ui/icon-tile';
import { icons } from '@/shared/ui/icons';

import type { ChallengeMethod } from '../model/schemas';

/** 카카오톡 자체 마크(노란 말풍선, Kakao 브랜드 자산). 다른 채널은 범주 색 배지. */
const KAKAO_MARK = require('@/assets/images/channel-kakao.svg');
const CHANNELS = {
  SMS: { icon: icons.sms, tone: 'teal' },
  EMAIL: { icon: icons.mail, tone: 'indigo' },
  TOTP: { icon: icons.totp, tone: 'violet' },
} as const;

/** 인증 수단 그림(방식 선택 카드, 코드 입력 안내). 장식이라 스크린 리더는 옆 글만 읽는다. */
export function ChannelTile({ method, size = 44 }: { method: ChallengeMethod; size?: number }) {
  if (method !== 'KAKAO') return <IconTile {...CHANNELS[method]} size={size} />;
  const box = { width: size, height: size };
  return (
    <Column style={box}>
      <RNHostView matchContents>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={box}>
          <Image source={KAKAO_MARK} style={box} />
        </View>
      </RNHostView>
    </Column>
  );
}
