import { signOut, useCapabilities } from '@/features/auth';
import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useOpenAlertModal } from '@/shared/model/alert-modal-store';

import { visibleCatalog } from '../model/catalog';
import { openMenuItem } from '../model/open-menu-item';

/**
 * 전체메뉴 화면의 동작: 계정 타입별로 보이는 카테고리, 항목·알림 열기, 로그아웃.
 * 화면(`menu-screen.tsx`)은 렌더링만 한다.
 */
export function useMenuScreen() {
  const { t } = useTranslation();
  const openAlert = useOpenAlertModal();
  const categories = visibleCatalog(useCapabilities());

  return {
    categories,
    openItem: openMenuItem,
    openNotices: () => openMenuItem('notices'),
    // 로그아웃은 확인 대화상자를 거친다(실수 탭 방지). 확인 후의 이동도 사용자 탭으로 시작하므로 연타 잠금을 거친다.
    // `signOut`은 서버 세션을 지운 뒤(짧은 타임아웃, 실패는 조용히 무시) 로컬 로그아웃한다.
    signOut: () =>
      openAlert({
        title: t('menu.signOutConfirm.title'),
        description: t('menu.signOutConfirm.message'),
        confirmLabel: t('menu.signOut'),
        destructive: true,
        onConfirm: () =>
          navigateOnce(() => {
            void signOut();
          }),
      }),
  };
}
