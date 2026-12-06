import { Column, Spacer, type Icon } from '@expo/ui';
import type { ComponentProps, ReactNode } from 'react';

import { spacing, useNativeColors } from '@/shared/theme';

import { DecorativeIcon } from './decorative-icon';
import { NativeText } from './native-text';

type IconName = ComponentProps<typeof Icon>['name'];

const BADGE = 56;
const ICON = 28;

/**
 * 단계 또는 상태 화면의 상단: 둥근 아이콘 배지, 굵은 두 줄 제목, 한 줄 설명 (Korpay 디자인 레이아웃으로
 *  잠금, 렌치, 다운로드, 방패 화면이 모두 공유). `tone`이 배지 색을 정한다: 기본 회색(점검·업데이트·비밀번호 변경·자동 로그아웃),
 *  주의 호박색(잠김·정지·보안 위험). 빨강(`action`)은 버튼에만 쓴다(2026-12-06).
 *  배지는 고정 정사각형이며 아이콘은 flexible spacer로 가운데 정렬하므로, 키가 크거나 넓은 글리프(잠금, 렌치)도 타원으로 늘어나지 않는다.
 */
export type StatusTone = 'neutral' | 'warning' | 'danger';
type Tone = StatusTone;

export function StatusHeader({ icon, title, body, children, tone = 'neutral' }: { icon?: IconName; title: string; body?: string; children?: ReactNode; tone?: Tone }) {
  const colors = useNativeColors();
  const badge = { neutral: [colors.tonal, colors.ink], warning: [colors.warningSurface, colors.warning], danger: [colors.dangerSurface, colors.danger] }[tone];

  return (
    <Column spacing={spacing.sm} style={{ width: '100%' }}>
      {icon ? (
        <Column alignment="center" style={{ width: BADGE, height: BADGE, borderRadius: BADGE / 2, backgroundColor: badge[0] }}>
          <Spacer flexible />
          {/* 장식용: 제목이 뜻을 전한다 (iOS VoiceOver가 심볼 이름을 읽지 않게) */}
          <DecorativeIcon name={icon} size={ICON} color={badge[1]} />
          <Spacer flexible />
        </Column>
      ) : null}
      {children}
      <NativeText variant="title">{title}</NativeText>
      {body ? <NativeText tone="secondary">{body}</NativeText> : null}
    </Column>
  );
}
