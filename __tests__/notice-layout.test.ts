// 공지 이미지 폭·페이지 높이: 넓은 시트에서 이미지가 아래 버튼(폼 폭 528, 좌우 여백 24 포함)과 양 끝이 맞는다.
import { imageWidthOf, pageHeightOf } from '@/features/notices/model/notice-layout';
import type { NoticePopup } from '@/features/notices/model/schemas';

const notice = (image: { width: number; height: number } | null, body = ''): NoticePopup =>
  ({ id: 1, title: '테스트 공지', body, image: image && { url: 'https://example.com/a.png', ...image }, required: false }) as unknown as NoticePopup;

test('이미지 폭: 폰은 여백만 빼고, 넓은 시트는 폼 폭에서 멈춘다', () => {
  expect(imageWidthOf(410)).toBe(362);
  expect(imageWidthOf(640)).toBe(480);
});

test('페이지 높이: 이미지 비율을 따르고 최대 높이를 넘지 않는다', () => {
  expect(pageHeightOf(notice({ width: 2, height: 1 }), 410, 1000)).toBe(24 + 181);
  expect(pageHeightOf(notice({ width: 1, height: 4 }), 410, 300)).toBe(24 + 300);
  // 글이 있으면 글 자리, 이미지가 없으면 글만 있는 높이.
  expect(pageHeightOf(notice({ width: 2, height: 1 }, '본문'), 410, 1000)).toBe(24 + 181 + 150);
  expect(pageHeightOf(notice(null, '본문'), 410, 1000)).toBe(24 + 312);
});
