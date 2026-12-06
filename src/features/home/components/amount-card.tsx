import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CardAction, HomeCard } from './home-card';

/** 화면 훅이 만든 금액 한 칸: 보이는 글자와 스크린 리더 문장(숨김 "금액 숨김", 못 불러옴 "불러오지 못함"). */
export type AmountView = { label: string; shown: string; spoken: string; sub?: string };

type Props = PropsWithChildren<{
  testID: string;
  view: AmountView;
  /** 오른쪽 회색 알약 버튼(토스 "내역"): 이 금액의 자세한 화면. */
  action: { label: string; onPress: () => void; testID: string };
  /** 맨 위 대표 카드(큰 금액, 한 단계 큰 모서리). */
  hero?: boolean;
}>;

/**
 * 금액 카드(토스 "12월에 쓴 돈" 줄): 왼쪽에 라벨 · 큰 금액 · 한 줄 보조 문구, 오른쪽에 회색 "내역"류 버튼.
 * 금액 묶음은 누를 수 없는 한 요소로 읽히고, 이동은 버튼 하나뿐이다. 버튼이 한 줄에 들어가지 않으면(큰 글꼴) 금액 아래로 내려간다.
 * `children`은 카드 맨 아래 줄(대표 카드의 "HH:mm 기준 ↻").
 */
export function AmountCard({ testID, view, action, hero = false, children }: Props) {
  return (
    <HomeCard shape={hero ? 'hero' : 'section'} gap={spacing.xs} testID={testID}>
      {/* 줄바꿈 행의 글 묶음은 `flexGrow`만 준다(`CardTitle` 이전 주석: Yoga single flex child 최적화로 줄바꿈이 안 일어남). */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md, rowGap: spacing.sm }}>
        <View
          testID={`${testID}-amount`}
          accessible
          accessibilityLabel={[view.label, view.spoken, view.sub].filter(Boolean).join(', ')}
          style={{ flexGrow: 1, gap: spacing.xs }}>
          <AppText variant={hero ? 'label' : 'subhead'} tone="secondary">
            {view.label}
          </AppText>
          <AppText variant={hero ? 'display' : 'figure'} tabular>
            {view.shown}
          </AppText>
          {view.sub ? (
            <AppText variant="subhead" tone="secondary" tabular>
              {view.sub}
            </AppText>
          ) : null}
        </View>
        <CardAction {...action} />
      </View>
      {children}
    </HomeCard>
  );
}
