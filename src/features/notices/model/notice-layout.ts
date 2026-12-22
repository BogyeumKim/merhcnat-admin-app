import { CONTENT_WIDTHS, spacing } from '@/shared/theme';

import type { NoticePopup } from './schemas';

/** 이미지 옆의 제목과 본문 몇 줄, 그리고 텍스트만 있는 공지를 위한 공간(더 긴 텍스트는 안에서 스크롤). */
const TEXT_WITH_IMAGE = 150;
/** 그림(`StatusArt` 96 + 간격 16)을 더한 높이. */
const TEXT_ONLY = 200 + 112;
/**
 * 시트 페이지 위·좌우 여백. 이미지도 이 안쪽에 둥근 카드로 둔다(2026-12-23): 시트 끝까지 채우면 한쪽에 상태 띠가 있는
 * 접힌 iPhone Duo에서 이미지가 띠 앞에서 잘려 오른쪽만 비었다.
 */
export const PAGE_INSET = spacing.lg;

/** 이미지 폭: 시트 안쪽 여백을 빼고 폼 폭까지. 넓은 시트에서도 아래 글·버튼(폼 폭)과 양 끝이 맞는다. */
export const imageWidthOf = (sheetWidth: number) => Math.min(sheetWidth - PAGE_INSET * 2, CONTENT_WIDTHS.form - PAGE_INSET * 2);

export const hasText = (notice: NoticePopup) => notice.body.length > 0;

/** 시트 너비에서의 이미지 높이. `maxImageHeight`를 넘지 않는다(세로로 긴 포스터는 잘라내며 버튼을 밀어내지 못하게 한다). */
export function imageHeightOf(notice: NoticePopup, width: number, maxImageHeight: number): number {
  return notice.image ? Math.min(Math.round((width * notice.image.height) / notice.image.width), maxImageHeight) : 0;
}

/** 페이지 높이: 이미지에 더해, 공지에 텍스트가 있으면 텍스트 공간. 이미지만 있는 공지는 이미지 높이뿐이다. */
export function pageHeightOf(notice: NoticePopup, width: number, maxImageHeight: number): number {
  if (!notice.image) return PAGE_INSET + TEXT_ONLY;
  return PAGE_INSET + imageHeightOf(notice, imageWidthOf(width), maxImageHeight) + (hasText(notice) ? TEXT_WITH_IMAGE : 0);
}
