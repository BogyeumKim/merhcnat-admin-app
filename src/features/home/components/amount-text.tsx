import { View } from 'react-native';

import { AppText } from '@/shared/ui/app-text';
import type { NativeTextTone, NativeTextVariant } from '@/shared/ui/native-text.types';

/**
 * 화면 훅이 만든 금액: 보이는 글자와 스크린 리더 문장(숨김 "금액 숨김", 못 불러옴 "불러오지 못함").
 * `reserve`: 금액을 숨겼을 때 자리만 잡아 둘 실제 금액(보이지 않게 깔아 숨기기 전후로 크기가 같다).
 */
export type Amount = { shown: string; spoken: string; reserve?: string };

type Props = { amount: Amount; variant: NativeTextVariant; tone?: NativeTextTone; /** 오른쪽 정렬 줄에서는 숨긴 글자도 오른쪽에 붙는다. */ alignEnd?: boolean };

/** 고정 폭 숫자의 금액. 늘 한 줄이다(`fit`). 부르는 쪽이 읽을 문장(`spoken`)을 묶음에 붙인다. */
export function AmountText({ amount, variant, tone, alignEnd = false }: Props) {
  if (!amount.reserve) {
    return (
      <AppText variant={variant} tone={tone} tabular fit>
        {amount.shown}
      </AppText>
    );
  }
  return (
    <View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <AppText variant={variant} tabular fit style={{ opacity: 0 }}>
          {amount.reserve}
        </AppText>
      </View>
      {/* 줄 높이가 달라(한글 대체 글꼴 없음) 위에 붙지 않게 잡아 둔 자리의 세로 가운데에 둔다. */}
      <View style={{ position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', ...(alignEnd ? { right: 0 } : { left: 0 }) }}>
        <AppText variant={variant} tone={tone} tabular fit>
          {amount.shown}
        </AppText>
      </View>
    </View>
  );
}
