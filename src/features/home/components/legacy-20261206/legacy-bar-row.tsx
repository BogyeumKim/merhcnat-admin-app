import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { formatAmount } from '../../model/format';

/** 막대 굵기(장식용 그래픽, 글자 영역이 아니다). 끝은 반원. */
const BAR_THICKNESS = 6;
/** 값이 없는 칸의 표시. 스크린 리더는 "-" 대신 "정보 없음"을 읽는다. */
const NO_VALUE = '-';

type BarRowProps = {
  label: string;
  /** 스크린 리더 이름(약어 대신 전체 이름). 없으면 `label`. */
  spokenLabel?: string;
  amount: number;
  /** 최댓값 대비 비율(0~1). 막대 폭이 된다. */
  ratio: number;
  /** 강조 행: 굵은 라벨, action 색 막대. 나머지는 보조색 라벨, `separator` 막대. */
  emphasis: boolean;
  /** 강조 막대 불투명도(진행 중인 오늘은 옅게). */
  barOpacity?: number;
  /** 강조 행 금액을 큰 숫자(`figure`)로(매출 리포트의 이번 주). */
  largeAmount?: boolean;
  /** 강조가 아닌 행의 금액도 보조색으로(비교 행). */
  muteOthers?: boolean;
  empty: boolean;
  hidden: boolean;
  testID?: string;
};

/**
 * [이름 | 금액] 한 줄(공간이 모자라면 금액이 아래 줄로) + 금액 비례 가로 막대. 최근 7일 목록과 매출 리포트 비교 행이 같은 모양을 쓴다.
 * 스크린 리더에는 행 전체가 한 요소("11월 26일 목요일, 125,000원"). 빈 상태는 금액 "-", 막대는 점 하나.
 */
export function BarRow({ label, spokenLabel, amount, ratio, emphasis, barOpacity = 1, largeAmount, muteOthers, empty, hidden, testID }: BarRowProps) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const money = t('home.amount', { amount: formatAmount(amount) });
  const shown = empty ? NO_VALUE : hidden ? t('home.hiddenAmount') : money;
  const spoken = empty ? t('home.noValue') : hidden ? t('home.hiddenAmountA11y') : money;

  return (
    <View testID={testID} accessible accessibilityLabel={`${spokenLabel ?? label}, ${spoken}`} style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.md, rowGap: spacing.xxs }}>
        <AppText variant={emphasis ? 'fieldLabel' : 'subhead'} tone={emphasis ? 'default' : 'secondary'} style={{ flexGrow: 1 }}>
          {label}
        </AppText>
        <AppText
          variant={emphasis && largeAmount ? 'figure' : 'label'}
          tone={empty || (muteOthers && !emphasis) ? 'secondary' : 'default'}
          tabular>
          {shown}
        </AppText>
      </View>
      <View
        style={{
          width: `${Math.round(ratio * 100)}%`,
          minWidth: BAR_THICKNESS,
          height: BAR_THICKNESS,
          borderRadius: BAR_THICKNESS / 2,
          backgroundColor: emphasis ? colors.action : colors.separator,
          opacity: emphasis ? barOpacity : 1,
        }}
      />
    </View>
  );
}
