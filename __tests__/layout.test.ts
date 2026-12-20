// 화면 셸 좌우 패딩(`sidePadding`). 실측 iPhone Duo: 오른쪽에만 상태 표시줄 띠(84pt), 펼침 951pt·접힘 466pt.
import { sidePadding } from '@/shared/theme/side-padding';

test('펼친 Duo: 최대 폭보다 넓으면 양쪽 같게(화면 가운데)', () => {
  expect(sidePadding(951, 0, 84, 528)).toEqual({ paddingLeft: 84, paddingRight: 84 });
  expect(sidePadding(951, 84, 0, 528)).toEqual({ paddingLeft: 84, paddingRight: 84 });
});

test('접힌 Duo: 콘텐츠가 창을 채우면 인셋 그대로(빈 쪽 폭을 버리지 않음)', () => {
  expect(sidePadding(466, 0, 84, 528)).toEqual({ paddingLeft: 0, paddingRight: 84 });
  // 펼친 Duo라도 대시보드(1200)는 창을 채우므로 인셋 그대로.
  expect(sidePadding(951, 0, 84, 1200)).toEqual({ paddingLeft: 0, paddingRight: 84 });
});

test('여유가 인셋 차이보다 작으면 여유만큼만 민다(띠를 넘지 않음)', () => {
  expect(sidePadding(652, 0, 84, 528)).toEqual({ paddingLeft: 40, paddingRight: 84 });
});

test('양쪽 인셋이 같으면 그대로', () => {
  expect(sidePadding(844, 47, 47, 528)).toEqual({ paddingLeft: 47, paddingRight: 47 });
  expect(sidePadding(816, 0, 0, 528)).toEqual({ paddingLeft: 0, paddingRight: 0 });
});
