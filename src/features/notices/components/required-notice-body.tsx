import { useState } from 'react';
import { ScrollView } from 'react-native';

import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';
import { StatusArt } from '@/shared/ui/status-art';

import { NoticeImage } from './notice-image';
import { hasText, imageHeightOf } from '../model/notice-layout';
import type { NoticePopup } from '../model/schemas';

/**
 * 필수 공지 다이얼로그 본문: 이미지(높이 상한) + 제목·본문. 높이를 정하지 않고 내용만큼 자란다(M3·iOS 알림 다이얼로그):
 * 다이얼로그 최대 높이에 닿으면 글만 줄어들어 안에서 스크롤된다(`flexShrink`). 이미지를 못 불러오면 제목·본문만(`NoticePage`와 같음).
 * 캐러셀 시트는 페이지 높이가 같아야 해서 고정 높이 `NoticePage`를 그대로 쓴다.
 */
export function RequiredNoticeBody({ notice, width, maxImageHeight }: { notice: NoticePopup; width: number; maxImageHeight: number }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = imageFailed ? null : notice.image;

  return (
    <>
      {image ? (
        <NoticeImage
          image={image}
          height={imageHeightOf(notice, width, maxImageHeight)}
          label={notice.title}
          onError={() => setImageFailed(true)}
        />
      ) : null}
      {hasText(notice) || !image ? (
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1 }}
          contentContainerStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: image ? spacing.md : spacing.lg }}>
          {image ? null : <StatusArt icon={icons.notice} tone="indigo" />}
          <AppText variant="title">{notice.title}</AppText>
          {notice.body ? <AppText tone="secondary">{notice.body}</AppText> : null}
        </ScrollView>
      ) : null}
    </>
  );
}
