import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useNativeColors } from '@/shared/theme';
import { WebScreen } from '@/shared/ui/web-screen';

import { useWebTab } from '../hooks/use-web-tab';
import type { WebTab } from '../model/web-paths';

/** 탭 하나 = WebView 하나. 처음 포커스되기 전에는 웹과 같은 배경만 그린다(`useWebTab`의 지연 마운트). */
function WebTabScreen({ tab }: { tab: WebTab }) {
  const { initialPath, rootPath, controllerRef, initialQuery, onMessage, onReload } = useWebTab(tab);
  const { canvas } = useNativeColors();
  const { t } = useTranslation();

  if (initialPath === null) return <View style={{ flex: 1, backgroundColor: canvas }} />;
  return (
    <WebScreen
      ref={controllerRef}
      path={rootPath}
      initialPath={initialPath}
      initialQuery={initialQuery}
      onMessage={onMessage}
      onReload={onReload}
      failureTitle={t(`web.loadFailedTitle.${tab}`)}
    />
  );
}

/** 거래 탭: 거래내역 목록·상세는 웹 라우트(`/transactions/...`). */
export function TransactionsTabScreen() {
  return <WebTabScreen tab="transactions" />;
}

/** 정산 탭. */
export function SettlementTabScreen() {
  return <WebTabScreen tab="settlement" />;
}

/** 전체메뉴 탭: 메뉴·가맹점 정보·로그아웃 요청(`auth.signOutRequest`)·설정 열기(`nav.openNative`)는 웹이 그린다. */
export function MenuTabScreen() {
  return <WebTabScreen tab="menu" />;
}
