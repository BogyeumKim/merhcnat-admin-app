import { cubicBezier } from 'react-native-reanimated';

/** Reanimated CSS 전환·애니메이션의 공용 곡선(빨리 시작해 부드럽게 멈춤). transform·opacity에만 쓴다. */
export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
