import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { AmountText, type Amount } from './amount-text';
import { DeltaPill, type Delta } from './delta-pill';
import { CardAction, HomeCard } from './home-card';

export type AmountView = Amount & { label: string; delta?: Delta };

type Props = PropsWithChildren<{
  testID: string;
  view: AmountView;
  /** 오른쪽 회색 알약 버튼(토스 "내역"): 이 금액의 자세한 화면. */
  action: { label: string; onPress: () => void; testID: string };
}>;

/**
 * 금액 카드(토스 "12월에 쓴 돈" 줄): 왼쪽에 라벨 · 큰 금액 · 비교 알약, 오른쪽에 회색 "내역"류 버튼, 아래(`children`)에 그림.
 * 금액 묶음은 누를 수 없는 한 요소로 읽힌다. 버튼이 한 줄에 들어가지 않으면(큰 글꼴) 금액 아래로 내려간다.
 */
export function AmountCard({ testID, view, action, children }: Props) {
  return (
    <HomeCard gap={spacing.md} testID={testID}>
      {/* 줄바꿈 행의 글 묶음은 `flexGrow`만 준다(`flex: 1`이면 Yoga가 폭 0에서 시작해 줄바꿈이 일어나지 않는다). */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: spacing.md, rowGap: spacing.sm }}>
        <View
          testID={`${testID}-amount`}
          accessible
          accessibilityLabel={[view.label, view.spoken, view.delta?.spoken].filter(Boolean).join(', ')}
          style={{ flexGrow: 1, gap: spacing.xs }}>
          <AppText variant="subhead" tone="secondary">
            {view.label}
          </AppText>
          <AmountText amount={view} variant="title" />
        </View>
        <CardAction {...action} />
      </View>
      {view.delta ? <DeltaPill delta={view.delta} /> : null}
      {children}
    </HomeCard>
  );
}
