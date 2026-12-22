import { Column, RNHostView } from '@expo/ui';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useNativeColors } from '@/shared/theme';

const VIEW = { width: 144, height: 112 } as const;

/** 위쪽만 둥근 막대(차트 규칙과 같음). */
const bar = (x: number, top: number) => `M${x} 86V${top + 4}a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4V86z`;

/**
 * 로그인 히어로 그림(장식): 결제 카드 위에 매출 막대 카드와 완료 체크. 앱이 하는 일(결제·매출·정산)을 한 장으로 보인다.
 * 숫자·글자는 넣지 않는다(가짜 데이터로 읽히지 않게). 색은 모두 토큰이라 다크 모드를 따른다.
 */
export function BrandArtHost({ width }: { width: number }) {
  const colors = useNativeColors();
  const size = { width, height: Math.round((width * VIEW.height) / VIEW.width) };

  return (
    <Column style={size}>
      <RNHostView matchContents>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={size}>
          <Svg {...size} viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}>
            <Defs>
              <LinearGradient id="card" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.heroStart} />
                <Stop offset="1" stopColor={colors.heroEnd} />
              </LinearGradient>
            </Defs>
            <G transform="rotate(-10 52 46)">
              <Rect x={6} y={16} width={96} height={62} rx={11} fill="url(#card)" />
              <Rect x={16} y={28} width={15} height={11} rx={3} fill={colors.onAction} opacity={0.9} />
              <Rect x={16} y={60} width={30} height={5} rx={2.5} fill={colors.onAction} opacity={0.6} />
              <Rect x={16} y={50} width={44} height={5} rx={2.5} fill={colors.onAction} opacity={0.6} />
            </G>
            <Rect x={58} y={34} width={74} height={66} rx={13} fill={colors.card} stroke={colors.hairline} strokeWidth={1} />
            <Path d={bar(71, 70)} fill={colors.chart1} opacity={0.35} />
            <Path d={bar(89, 60)} fill={colors.chart1} opacity={0.6} />
            <Path d={bar(107, 47)} fill={colors.chart1} />
            <Circle cx={130} cy={36} r={12} fill={colors.success} stroke={colors.card} strokeWidth={3} />
            <Path d="M125 36.5l3.6 3.4 6-7" fill="none" stroke={colors.card} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      </RNHostView>
    </Column>
  );
}
