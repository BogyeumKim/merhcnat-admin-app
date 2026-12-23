import { inlineIconSize } from '@/shared/theme/inline-icon-size';

test('글자와 함께 커지되 작아지지 않고 1.5배에서 멈춘다', () => {
  expect([0.85, 1, 1.3, 2, 3.1].map((scale) => inlineIconSize(20, scale))).toEqual([20, 20, 26, 30, 30]);
});
