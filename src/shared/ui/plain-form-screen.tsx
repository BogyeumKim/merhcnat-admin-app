import { Column, Spacer } from '@expo/ui';
import { LinearGradient } from 'expo-linear-gradient';
import { HeaderShownContext } from 'expo-router/react-navigation';
import { Children, use, type PropsWithChildren, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { CONTENT_WIDTHS, FORM_PANES_MAX_WIDTH, spacing, useNativeColors, useSidePadding, useWindowLayout } from '@/shared/theme';

import { NativeFormScroll } from './native-form-scroll';
import { NativeHost } from './native-host';

/** `aside` 위·아래 여백(dp). 한 컬럼은 폼 스크롤 첫 요소 위아래, 두 칸은 왼쪽 칸 안에서 같은 값(위 여백은 오른쪽 첫 입력란 높이도 맞춘다). */
export type AsideInset = { top: number; bottom: number };

type PlainFormScreenProps = PropsWithChildren<{
  /** 스크롤되는 폼 아래, 키보드 위에 고정되는 영역 (주요 액션). `@expo/ui` 요소. 두 칸에서도 폼(오른쪽) 칸에 속한다. */
  footer?: ReactNode;
  /**
   * 화면 안내(브랜드 히어로, 상태 헤더 등). `@expo/ui` 요소. 넓은 창(`useWindowLayout().formPanes === 2`)에서는 왼쪽 칸(따로 스크롤)에,
   * 그 밖(폰, 낮은 창, 손쉬운 사용 글꼴)에서는 폼 스크롤의 첫 요소로 그린다.
   */
  aside?: ReactNode;
  /** `aside` 위·아래 여백. 기본 0. */
  asideInset?: AsideInset;
  /**
   * 안내 쪽 배경에 까는 옅은 색(브랜드·상태 색조의 옅은 면). 한 컬럼은 화면 위에서 아래로 사라지는 띠, 두 칸은 왼쪽 절반 전체다.
   * 배경은 안전 영역을 넘어 창 끝까지 칠하고(Duo 상태 띠 포함) 내용만 안쪽에 둔다.
   */
  wash?: string;
}>;

export const NO_ASIDE_INSET: AsideInset = { top: 0, bottom: 0 };

/**
 * 헤더 없는 전체 화면 폼 (시트가 아니라 스택의 화면): 상단은 상태 표시줄 인셋, 푸터는 키보드 위에 고정.
 *  로그인(`BrandedFormScreen`)·차단 화면(`BlockingScreenLayout`)·비밀번호 변경도 이 셸 위에 `aside`(히어로·상태 헤더)만 더한다.
 *  칸 수는 이 셸 한 곳에서만 정한다(`formPanes`, 2026-12-01 사용자 결정): 넓은 창이고 오른쪽 본문(children)이 있으면 왼쪽 `aside` · 오른쪽 폼 두 칸(같은 폭,
 *  폴더블 접힘선이 두 칸 사이에 온다), 폰은 지금과 같은 한 컬럼. 화면 컴포넌트는 창 크기로 분기하지 않는다.
 *  두 칸은 같은 윗선에서 시작한다(왼쪽 첫 요소와 오른쪽 첫 입력란이 `asideInset.top` 높이): 폼 칸은 키보드·고정 푸터를 맡는
 *  네이티브 스크롤이라 세로 가운데에 둘 수 없고, 왼쪽만 가운데면 두 칸의 시작 높이가 어긋난다.
 *  폼 칸의 네이티브 Host는 칸 수와 상관없이 같은 트리 위치에 있다: 접기·펼치기로 칸 수가 바뀌어도 입력란이 다시 마운트되지 않아 입력값이 남는다.
 */
export function PlainFormScreen({ children, footer, aside, asideInset = NO_ASIDE_INSET, wash }: PlainFormScreenProps) {
  const insets = useSafeAreaInsets();
  const topInset = useScreenTopInset();
  // 네이티브 헤더가 보이면(설정 > 비밀번호 변경) 내용이 이미 헤더 아래에서 시작한다(`TabScreen`과 같음).
  const headerShown = use(HeaderShownContext);
  const native = useNativeColors();
  const { formPanes } = useWindowLayout();
  // 오른쪽 칸에 둘 본문(입력란·상세 카드)이 있을 때만 나눈다: 버튼뿐인 화면(자동 로그아웃, 상세 없는 차단 화면)은
  // 오른쪽 칸에 버튼 하나만 떠 보여(펼친 Fold·Duo 실측) 한 컬럼 그대로 둔다.
  const split = aside != null && Children.toArray(children).length > 0 && formPanes > 1;
  // 한 컬럼은 `FormColumn` 폼 폭 기준. 두 칸은 나눔선이 화면 가운데(폴더블 접힘선)에 와야 해 폭과 상관없이 양쪽을 맞춘다(최대 폭 0):
  // 창을 채우는 두 칸에 인셋을 그대로 쓰면 펼친 Duo에서 나눔선이 접힘선보다 42pt 왼쪽에 왔다(실측).
  const sidePadding = useSidePadding(split ? 0 : CONTENT_WIDTHS.form);
  const asideBlock = aside == null ? null : <InlineAside inset={asideInset}>{aside}</InlineAside>;

  return (
    <View style={{ flex: 1, backgroundColor: native.background, paddingTop: headerShown ? 0 : topInset, ...sidePadding }}>
      {wash ? (
        <View pointerEvents="none" style={WASH}>
          <LinearGradient colors={[wash, split ? native.infoSurface : native.background]} locations={split ? undefined : WASH_FADE} style={{ flex: 1 }} />
          {split ? <View style={{ flex: 1 }} /> : null}
        </View>
      ) : null}
      <View style={[{ flex: 1, flexDirection: 'row' }, split ? SPLIT_ROW : null]}>
        {split ? (
          <View style={{ flex: 1 }}>
            <NativeHost fill>
              <NativeFormScroll bottomInset={insets.bottom}>{asideBlock}</NativeFormScroll>
            </NativeHost>
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <NativeHost fill>
            <NativeFormScroll fullWindow bottomInset={insets.bottom} footer={footer}>
              {/* 두 칸: 첫 입력란을 왼쪽 첫 요소와 같은 높이로 내린다(`InlineAside` 위 여백 = 이 간격 + 컬럼 간격 md). */}
              {split ? <Spacer size={Math.max(0, asideInset.top - spacing.md)} /> : asideBlock}
              {children}
            </NativeFormScroll>
          </NativeHost>
        </View>
      </View>
    </View>
  );
}

/** 두 칸 전체 최대 폭: `FORM_PANES_MAX_WIDTH`(한 칸 ≈ 한 컬럼 폼 폭). 칸 사이는 각 칸의 좌우 여백(lg)이 만든다. */
const SPLIT_ROW = { width: '100%', maxWidth: FORM_PANES_MAX_WIDTH, alignSelf: 'center' } as const;

/**
 * 배경 층: 창 전체를 덮는다. 두 칸은 왼쪽 반(접는 선까지)만 칠하고, 한 컬럼은 위에서 아래로 페이지 색까지 사라진다.
 * 폭 `'50%'`는 부모의 좌우 패딩(안전 영역)을 뺀 폭 기준이라 접는 선보다 왼쪽에서 끝났다(펼친 Duo): 두 칸을 `flex`로 나눈다.
 */
const WASH = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row' } as const;
/** 한 컬럼: 화면 위 45%에서 끝난다(입력란은 거의 페이지 색 위에 온다). */
const WASH_FADE = [0, 0.45] as const;

/** 폼 스크롤 안(한 컬럼) 또는 왼쪽 칸 스크롤 안(두 칸)의 `aside`: 위·아래 여백만 더한다. */
function InlineAside({ children, inset }: PropsWithChildren<{ inset: AsideInset }>) {
  return <Column style={{ width: '100%', paddingTop: inset.top, paddingBottom: inset.bottom }}>{children}</Column>;
}
