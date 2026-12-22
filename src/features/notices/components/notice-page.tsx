import { useState } from 'react';
import { View } from 'react-native';

import { radius } from '@/shared/theme';
import { icons } from '@/shared/ui/icons';
import { NativeFormScroll } from '@/shared/ui/native-form-scroll';
import { NativeHost } from '@/shared/ui/native-host';
import { NativeText } from '@/shared/ui/native-text';
import { StatusHeader } from '@/shared/ui/status-header';

import { NoticeImage } from './notice-image';
import { hasText, imageHeightOf, imageWidthOf, PAGE_INSET } from '../model/notice-layout';
import type { NoticePopup } from '../model/schemas';

/**
 * 캐러셀의 한 페이지. 세 가지 형태 중 하나다: 이미지만(텍스트는 이미지 안에 있음, 페이지 높이를 채움), 이미지 아래 제목과 본문,
 * 또는 텍스트만. 이미지를 불러오지 못하면 텍스트만 형태로 바뀐다(2026-12-06). 텍스트는 네이티브 스크롤 안에 두어 긴 본문이 버튼을 밀어내지 않는다.
 */
export function NoticePage({
  notice,
  width,
  height,
  maxImageHeight,
  showImage,
}: {
  notice: NoticePopup;
  width: number;
  height: number;
  maxImageHeight: number;
  /** 현재 페이지 근처만 `true`. 멀리 있는 페이지는 같은 높이의 빈 자리만 둬 레이아웃은 그대로 둔다. */
  showImage: boolean;
}) {
  // 이미지를 못 불러오면 빈 페이지 대신 제목·본문(이미지만 있는 공지도 제목은 있다).
  const [imageFailed, setImageFailed] = useState(false);
  const image = imageFailed ? null : notice.image;
  // 페이지 높이는 모든 페이지가 같다(가장 큰 페이지, 넘길 때 시트가 출렁이지 않게). 사진만 있는 페이지는 사진이 그 높이를
  // 채운다(`cover`): 사진 아래가 빈 면으로 남지 않는다(펼친 Fold에서 사진 아래 1/3이 비었다).
  const imageWidth = imageWidthOf(width);
  const imageHeight = hasText(notice) ? imageHeightOf(notice, imageWidth, maxImageHeight) : height - PAGE_INSET;

  return (
    <View style={{ width, height, paddingTop: PAGE_INSET }}>
      {image ? (
        <View style={{ alignSelf: 'center', width: imageWidth, height: imageHeight, borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden' }}>
          {showImage ? <NoticeImage image={image} height={imageHeight} label={notice.title} onError={() => setImageFailed(true)} /> : null}
        </View>
      ) : null}
      {hasText(notice) || !image ? (
        <View style={{ flex: 1 }}>
          <NativeHost fill>
            <NativeFormScroll bottomInset={0}>
              {/* 사진이 없는 공지는 그림이 첫인상을 맡는다. */}
              {image ? (
                <NativeText variant="title">{notice.title}</NativeText>
              ) : (
                <StatusHeader icon={icons.notice} tone="indigo" title={notice.title} />
              )}
              {notice.body ? <NativeText tone="secondary">{notice.body}</NativeText> : null}
            </NativeFormScroll>
          </NativeHost>
        </View>
      ) : null}
    </View>
  );
}
