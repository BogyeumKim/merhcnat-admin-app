import type { SFSymbol } from 'expo-symbols';

/**
 * 하단 탭의 단일 기준. `name`은 `src/app/(tabs)/`의 라우트 파일명과 같아야 한다.
 *  `labelKey`는 i18n 키. iOS는 `sf`(SF Symbols), Android는 `md`(Material Symbols 이름)를 쓴다.
 *  `NativeTabs`는 `Icon`과 달리 에셋이 아닌 이름 문자열을 받으므로 탭 아이콘은 `shared/ui/icons.ts`가 아니라 여기서만 정의한다.
 *  `web`: 화면이 WebView 하나(`features/web-tabs`)인 탭. 같은 탭 다시 누름은 웹이 처리하므로(`tab.reselect`: 루트로 되감기·맨 위로)
 *  네이티브 맨 위로 스크롤·스택 루트로 돌아가기 효과를 끈다(WKWebView 스크롤 뷰가 웹과 따로 움직이지 않게).
 */
export const TAB_ITEMS = [
  { name: 'index', labelKey: 'tabs.home', sf: { default: 'house', selected: 'house.fill' }, md: 'home', web: false },
  { name: 'transactions', labelKey: 'tabs.transactions', sf: { default: 'creditcard', selected: 'creditcard.fill' }, md: 'credit_card', web: true },
  {
    name: 'settlement',
    labelKey: 'tabs.settlement',
    sf: { default: 'wonsign.circle', selected: 'wonsign.circle.fill' },
    md: 'account_balance_wallet',
    web: true,
  },
  { name: 'menu', labelKey: 'tabs.menu', sf: { default: 'line.3.horizontal', selected: 'line.3.horizontal' }, md: 'menu', web: true },
] as const satisfies readonly {
  name: string;
  labelKey: `tabs.${string}`;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: string;
  web: boolean;
}[];

/**
 * Android 탭 라벨 크기(sp): M3 내비게이션 바 라벨 = label-medium 12sp. 선택/비선택 같은 크기라 선택 시 글자가 커지며 흔들리지 않는다.
 *  react-native-screens 기본값도 12sp지만 Material 버전이 바뀌어도 사양이 유지되도록 명시한다.
 */
export const TAB_LABEL_FONT_SIZE = 12;

export type TabName =(typeof TAB_ITEMS)[number]['name'];

/** 탭 라우트 이름의 라벨 키. 모르는 이름(아직 탭 상태가 없을 때 등)은 첫 탭(홈): `NativeTabs`의 초기 탭과 같다. */
export function tabLabelKey(name: string | undefined) {
  return (TAB_ITEMS.find((tab) => tab.name === name) ?? TAB_ITEMS[0]).labelKey;
}
