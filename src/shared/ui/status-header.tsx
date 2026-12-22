import { Column, RNHostView } from '@expo/ui';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { spacing } from '@/shared/theme';

import type { DecorativeIconProps } from './decorative-icon.types';
import { NativeText } from './native-text';
import { STATUS_ART, StatusArt, type StatusMark } from './status-art';
import type { Tone } from './tones';

type StatusHeaderProps = {
  icon: DecorativeIconProps['name'];
  title: string;
  body?: string;
  children?: ReactNode;
  tone?: Tone;
  /** 그림 오른쪽 아래 표시. 생략하면 `warning`·`danger`만 느낌표. */
  mark?: StatusMark;
  /** 생체·완료 순간: iOS SF Symbols bounce 한 번. */
  effect?: boolean;
};

/**
 * 단계 또는 상태 화면의 상단: 겹친 아이콘 그림(`StatusArt`), 굵은 제목, 한 줄 설명. 차단·오류·시트 화면이 모두 공유한다.
 *  `tone`이 그림 색을 정한다: 점검·업데이트·비밀번호 변경 등은 범주 색, 잠김·정지·보안 위험은 주의 호박색(+ 느낌표). 빨강(`action`)은 버튼에만 쓴다.
 *  RN 그림을 `RNHostView`로 넣으므로 크기를 명시한다(`BrandLogoHost`와 같음).
 */
export function StatusHeader({ icon, title, body, children, tone = 'neutral', mark, effect }: StatusHeaderProps) {
  return (
    <Column spacing={spacing.sm} style={{ width: '100%' }}>
      <Column style={{ width: STATUS_ART.width, height: STATUS_ART.height + spacing.sm }}>
        <RNHostView matchContents>
          <View style={STATUS_ART}>
            <StatusArt icon={icon} tone={tone} effect={effect} mark={mark ?? (tone === 'warning' || tone === 'danger' ? 'alert' : undefined)} />
          </View>
        </RNHostView>
      </Column>
      {children}
      <NativeText variant="title">{title}</NativeText>
      {body ? <NativeText tone="secondary">{body}</NativeText> : null}
    </Column>
  );
}
