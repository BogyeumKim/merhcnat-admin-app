import { Column, RNHostView } from '@expo/ui';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { spacing, useWindowLayout } from '@/shared/theme';

import type { DecorativeIconProps } from './decorative-icon.types';
import { IconTile } from './icon-tile';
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
  /**
   * 아래에 입력란이 이어지는 화면(비밀번호 변경). 한 컬럼에서는 큰 그림 대신 작은 배지를 쓴다: 큰 그림은 360dp 폰에서 마지막 입력란을
   * 고정 버튼 뒤로 밀어 칸이 없는 것처럼 보였다(2026-12-22 사용자 지적과 같은 문제). 두 칸은 왼쪽 칸이 따로라 큰 그림 그대로다.
   */
  aboveForm?: boolean;
};

const FORM_TILE = 44;

/**
 * 단계 또는 상태 화면의 상단: 겹친 아이콘 그림(`StatusArt`), 굵은 제목, 한 줄 설명. 차단·오류·시트 화면이 모두 공유한다.
 *  `tone`이 그림 색을 정한다: 점검·업데이트·비밀번호 변경 등은 범주 색, 잠김·정지·보안 위험은 주의 호박색(+ 느낌표). 빨강(`action`)은 버튼에만 쓴다.
 *  RN 그림을 `RNHostView`로 넣으므로 크기를 명시한다(`BrandLogoHost`와 같음).
 */
export function StatusHeader({ icon, title, body, children, tone = 'neutral', mark, effect, aboveForm = false }: StatusHeaderProps) {
  const { formPanes } = useWindowLayout();

  return (
    <Column spacing={spacing.sm} style={{ width: '100%' }}>
      {aboveForm && formPanes === 1 ? (
        <IconTile icon={icon} tone={tone} size={FORM_TILE} solid />
      ) : (
        <Column style={{ width: STATUS_ART.width, height: STATUS_ART.height + spacing.sm }}>
          <RNHostView matchContents>
            <View style={STATUS_ART}>
              <StatusArt icon={icon} tone={tone} effect={effect} mark={mark ?? (tone === 'warning' || tone === 'danger' ? 'alert' : undefined)} />
            </View>
          </RNHostView>
        </Column>
      )}
      {children}
      <NativeText variant="title">{title}</NativeText>
      {body ? <NativeText tone="secondary">{body}</NativeText> : null}
    </Column>
  );
}
