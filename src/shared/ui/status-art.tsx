import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';

import { useNativeColors } from '@/shared/theme';

import { AppIcon } from './app-icon';
import type { DecorativeIconProps } from './decorative-icon.types';
import { EffectIcon } from './effect-icon';
import { icons } from './icons';
import { useToneColors, type Tone } from './tones';

/** 그림 전체 크기. `@expo/ui` 트리에 넣을 때 `RNHostView`가 이 크기를 쓴다(`StatusHeader`). */
export const STATUS_ART = { width: 112, height: 96 } as const;

const TILE = { size: 60, left: 24, top: 18, radius: 18, icon: 32 } as const;
const MARK = { size: 32, dot: 26, icon: 16 } as const;

/** 오른쪽 아래 작은 표시: 주의(느낌표) 또는 완료(체크). 뜻은 제목이 전하고, 색만으로 구분하지 않게 모양을 함께 둔다. */
export type StatusMark = 'alert' | 'done';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** 나타날 때 한 번만: 살짝 커지며 또렷해진다. "동작 줄이기"면 없다. */
const appear = (from: number, duration: number, delay: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ scale: from }] },
    100: { opacity: 1, transform: [{ scale: 1 }], easing: EASE_OUT },
  })
    .duration(duration)
    .delay(delay)
    .reduceMotion(ReduceMotion.System);

const ART_IN = appear(0.92, 240, 0);
const MARK_IN = appear(0.9, 200, 100);

/**
 * 상태·차단·시트 화면의 겹친 그림(장식): 옅은 원 → 기울어진 뒤 타일 → 색을 꽉 채운 앞 타일과 아이콘 → 작은 표시(`mark`).
 * 상태마다 색조(`tone`)와 아이콘만 바꿔 모든 화면이 같은 모양을 쓴다. 이미지 파일 없이 토큰 색만 써서 다크 모드를 그대로 따른다.
 * `effect`는 생체·완료 순간용(iOS SF Symbols bounce).
 */
export function StatusArt({ icon, tone, mark, effect = false }: { icon: DecorativeIconProps['name']; tone: Tone; mark?: StatusMark; effect?: boolean }) {
  const colors = useNativeColors();
  const { fill, onFill } = useToneColors(tone);
  const TileIcon = effect ? EffectIcon : AppIcon;

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={STATUS_ART}>
      <Animated.View entering={ART_IN} style={{ flex: 1 }}>
        <View style={{ position: 'absolute', width: STATUS_ART.height, height: STATUS_ART.height, borderRadius: STATUS_ART.height / 2, backgroundColor: fill, opacity: 0.12 }} />
        <View
          style={{
            position: 'absolute',
            left: TILE.left - 6,
            top: TILE.top,
            width: TILE.size,
            height: TILE.size,
            borderRadius: TILE.radius,
            borderCurve: 'continuous',
            backgroundColor: fill,
            opacity: 0.24,
            transform: [{ rotate: '-14deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: TILE.left,
            top: TILE.top,
            width: TILE.size,
            height: TILE.size,
            borderRadius: TILE.radius,
            borderCurve: 'continuous',
            overflow: 'hidden',
            backgroundColor: fill,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {/* 위쪽이 살짝 밝은 면: 평평한 색 타일보다 입체로 보인다(그림자 없음). */}
          <LinearGradient colors={['#FFFFFF33', '#FFFFFF00']} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
          <TileIcon name={icon} size={TILE.icon} color={onFill} />
        </View>
      </Animated.View>
      {mark ? <Mark key={mark} mark={mark} ring={colors.card} /> : null}
    </View>
  );
}

function Mark({ mark, ring }: { mark: StatusMark; ring: string }) {
  const { fill, onFill } = useToneColors(mark === 'done' ? 'green' : 'warning');

  return (
    <Animated.View
      entering={MARK_IN}
      style={{
        position: 'absolute',
        left: TILE.left + TILE.size - MARK.size / 2,
        top: TILE.top + TILE.size - MARK.size / 2,
        width: MARK.size,
        height: MARK.size,
        borderRadius: MARK.size / 2,
        backgroundColor: ring,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View style={{ width: MARK.dot, height: MARK.dot, borderRadius: MARK.dot / 2, backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}>
        <AppIcon name={mark === 'done' ? icons.selected : icons.alertMark} size={MARK.icon} color={onFill} />
      </View>
    </Animated.View>
  );
}
