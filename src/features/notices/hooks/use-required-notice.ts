import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { getAccountKey } from '@/features/auth';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useBlockBackButton } from '@/shared/lib/use-block-back-button';
import { spacing, useSidePadding } from '@/shared/theme';

import { REQUIRED_DIALOG } from '../components/config/required-dialog';
import { acknowledgeNotice, getAcknowledgedIds } from '../model/acknowledged';
import { requiredNoticesOf } from '../model/notice-queue';
import { markNoticeShown } from '../model/shown-store';
import { usePopupNoticesData } from '../queries/use-popup-notices-data';

/**
 * 필수 공지 다이얼로그의 동작: 필수 공지를 하나씩 보여주고 [확인]을 누를 때만 다음으로 넘어가거나 닫는다.
 * 바깥 탭·스와이프(라우트 옵션)와 Android 뒤로가기로는 닫히지 않는다. "오늘 하루 보지 않기"는 없고, [확인]한 공지는 계정별로 저장해 다시 띄우지 않는다.
 */
export function useRequiredNotice() {
  const { data } = usePopupNoticesData();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // 다이얼로그 + 좌우 여백을 한 상자로 본다: 접힌 Duo는 카메라 띠(84pt) 쪽만 피하고, 펼친 Duo는 화면 가운데.
  const sidePadding = useSidePadding(REQUIRED_DIALOG.maxWidth + spacing.lg * 2);
  // 열릴 때 목록을 고정한다(백그라운드 refetch로 순서가 바뀌지 않게).
  const [notices] = useState(() => requiredNoticesOf(data ?? [], getAcknowledgedIds(getAccountKey())));
  const [index, setIndex] = useState(0);

  useBlockBackButton();

  // 보여줄 공지가 없으면(오래된 링크, 캐시 없음) 바로 닫는다.
  useEffect(() => {
    if (notices.length === 0 && router.canGoBack()) router.back();
  }, [notices.length]);

  const width = Math.min(windowWidth - sidePadding.paddingLeft - sidePadding.paddingRight - spacing.lg * 2, REQUIRED_DIALOG.maxWidth);
  const maxImageHeight = Math.round(windowHeight * REQUIRED_DIALOG.maxImageShare);
  const notice = notices[index] ?? null;

  return {
    notice,
    width,
    /** 막(화면 전체) 안 좌우 패딩: 다이얼로그는 이 안에서 가운데. */
    sidePadding,
    maxImageHeight,
    /** 여러 건이면 "1 / 2". 한 건이면 `null`. */
    position: notices.length > 1 ? { index: index + 1, count: notices.length } : null,
    confirm: () => {
      // [확인]한 공지는 이 계정에 다시 띄우지 않는다(앱에 저장, 로그아웃해도 유지).
      if (notice) acknowledgeNotice(getAccountKey(), notice.id);
      if (index < notices.length - 1) setIndex(index + 1);
      else {
        markNoticeShown('/notice-required');
        navigateOnce(() => router.back());
      }
    },
  };
}
