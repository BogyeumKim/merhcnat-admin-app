import { Column } from '@expo/ui';
import type { ReactNode } from 'react';

import { useSupportContact, type SupportContact } from '@/shared/api/support-contact';
import { spacing, useWindowLayout } from '@/shared/theme';

import { useHeroAsideInset } from './brand-hero';
import { BrandLogoHost } from './brand-logo';
import type { IconSource } from './icons';
import { NativeButton } from './native-button';
import type { NativeButtonProps } from './native-button.types';
import { NO_ASIDE_INSET, PlainFormScreen } from './plain-form-screen';
import { StatusHeader } from './status-header';
import { SupportContactButtons } from './support-contact-buttons';
import { useToneColors, type Tone } from './tones';

/**
 * 차단 화면의 아래 버튼. 기본은 셸의 `filled`(주 행동, 점검·업데이트·자동 로그아웃).
 * 고객센터 연락이 주 행동인 계정 안내(잠김·정지·권한 없음)는 [로그인 화면으로]를 `text`로 낮춘다(2026-12-06).
 */
type BlockingAction = Pick<NativeButtonProps, 'label' | 'onPress' | 'testID' | 'variant'>;

type BlockingScreenLayoutProps = {
  /** 상태 배지 아이콘(`icons.<이름>`). */
  icon: IconSource;
  /** 그림과 배경 색조: 잠김·정지·보안 위험은 `warning`(느낌표가 붙는다), 그 밖은 범주 색. */
  tone: Tone;
  /** 이미 번역된 제목(두 줄까지 자연스럽게 줄바꿈). */
  title: string;
  /** 이미 번역된 설명. */
  description?: string;
  /** 상세 카드(점검 시간표, 버전 비교, 가린 아이디 등). `@expo/ui` 요소. */
  details?: ReactNode;
  /** 하단 고정 주 버튼(로그인 화면으로, 업데이트하기 등). 없으면 버튼 없음. */
  primaryAction?: BlockingAction;
  /** 주 버튼 위에 고객센터 연락 버튼 한 쌍(`SupportContactButtons`)을 둔다. 연락처를 받지 못했으면 나오지 않는다. */
  showSupport?: boolean;
};

const LOGO_HEIGHT = 32;

/**
 * 차단 화면(점검·계정 잠김·정지·필수 업데이트·보안 위험 기기·자동 로그아웃) 공용 셸 (PDF p33~42).
 *  로그인과 같은 구조: 로고 + 상태 헤더(배지·제목·설명)가 `aside`, 상세 카드가 폼 본문, 버튼은 아래 고정 푸터.
 *  넓은 창은 왼쪽 안내 · 오른쪽 상세·버튼 두 칸, 상세가 없거나 폰이면 한 컬럼(칸 수는 `PlainFormScreen`이 정한다).
 *  버튼은 셸이 데이터(`showSupport`, `primaryAction`)로 직접 그린다: 화면마다 버튼 색·순서가 갈라지지 않게 한다.
 *  손쉬운 사용 글꼴에서는 푸터가 스크롤 맨 끝으로 옮겨진다(`NativeFormScroll`). 뒤로가기는 화면이 정한다: 점검·업데이트·보안 위험은 `useBlockBackButton(true, 'exit')`(앱 종료), 잠김·정지는 로그인 화면(`useAccountNoticeActions`).
 */
export function BlockingScreenLayout({ icon, tone, title, description, details, primaryAction, showSupport = false }: BlockingScreenLayoutProps) {
  const { isShort, isLargeText } = useWindowLayout();
  // 로그인 히어로와 같은 규칙: 기본 글꼴의 낮은 창(가로 폰·분할 화면)에서만 뺀다. 큰 글꼴은 어차피 스크롤하므로 보인다.
  const showLogo = !isShort || isLargeText;
  const { surface } = useToneColors(tone);
  const heroInset = useHeroAsideInset(0);
  const supportContact = useSupportContact();
  const contact = showSupport ? supportContact : null;
  // 푸터는 있는지 여부로 고정 영역을 만들므로, 버튼이 하나도 없으면 요소 자체를 넘기지 않는다.
  const footer = primaryAction || contact ? <BlockingActions primaryAction={primaryAction} contact={contact} /> : undefined;

  return (
    <PlainFormScreen
      wash={surface}
      footer={footer}
      // 로고가 없으면 상태 헤더가 스크롤 맨 위에서 시작한다(이전과 같음).
      asideInset={showLogo ? heroInset : NO_ASIDE_INSET}
      aside={
        // 로고~배지 간격 lg = 이전 로고 아래 패딩(sm) + 컬럼 간격(md).
        <Column spacing={spacing.lg} style={{ width: '100%' }}>
          {showLogo ? <BrandLogoHost height={LOGO_HEIGHT} /> : null}
          <StatusHeader icon={icon} tone={tone} title={title} body={description} />
        </Column>
      }>
      {details}
    </PlainFormScreen>
  );
}

/** 하단 버튼: 고객센터 연락(선택)이 위, 주 버튼이 아래. */
function BlockingActions({ primaryAction, contact }: Pick<BlockingScreenLayoutProps, 'primaryAction'> & { contact: SupportContact | null }) {
  return (
    <>
      {contact ? <SupportContactButtons contact={contact} /> : null}
      {primaryAction ? <NativeButton variant="filled" {...primaryAction} /> : null}
    </>
  );
}
