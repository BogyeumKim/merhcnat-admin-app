import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useOpenAlertModal } from '@/shared/model/alert-modal-store';

import { signOut } from '../model/sign-out';

/**
 * 사용자가 시작한 로그아웃(웹 전체메뉴 → 브리지 `auth.signOutRequest`): 확인 대화상자를 거친다(실수 탭 방지).
 * 확인했을 때만 `signOut()`(서버 로그아웃 최대 3초 → 결과와 무관하게 로컬 로그아웃). 확인 뒤의 이동도 사용자 탭으로 시작하므로 연타 잠금을 거친다.
 * 취소·바깥 탭·뒤로가기는 아무것도 하지 않는다. 이미 대화상자가 떠 있으면 알림 store가 다시 열지 않는다.
 */
export function useConfirmSignOut() {
  const { t } = useTranslation();
  const openAlert = useOpenAlertModal();

  return () =>
    openAlert({
      title: t('menu.signOutConfirm.title'),
      description: t('menu.signOutConfirm.message'),
      confirmLabel: t('menu.signOut'),
      destructive: true,
      onConfirm: () =>
        navigateOnce(() => {
          void signOut();
        }),
    });
}
