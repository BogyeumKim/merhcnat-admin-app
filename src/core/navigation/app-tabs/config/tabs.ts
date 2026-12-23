/**
 * 하단 탭의 단일 기준. `name`은 `src/app/(tabs)/`의 라우트 파일명과 같아야 한다.
 *  `labelKey`는 i18n 키. `icon`은 두 플랫폼 공통 그림(Microsoft Fluent regular → 선택하면 filled, 토스·SOL 탭처럼 선 → 채움, MIT).
 *  네이티브 탭 바는 SVG를 받지 못해 28pt PNG(1x·2x·3x)를 쓰고, 색은 탭 바가 입힌다(`renderingMode="template"`).
 *  `web`: 화면이 WebView 하나(`features/web-tabs`)인 탭. 같은 탭 다시 누름은 웹이 처리하므로(`tab.reselect`: 루트로 되감기·맨 위로)
 *  네이티브 맨 위로 스크롤·스택 루트로 돌아가기 효과를 끈다(WKWebView 스크롤 뷰가 웹과 따로 움직이지 않게).
 */
export const TAB_ITEMS = [
  {
    name: 'index',
    labelKey: 'tabs.home',
    icon: { default: require('@/assets/tab-icons/home-regular.png'), selected: require('@/assets/tab-icons/home-filled.png') },
    web: false,
  },
  {
    name: 'transactions',
    labelKey: 'tabs.transactions',
    icon: { default: require('@/assets/tab-icons/receipt-regular.png'), selected: require('@/assets/tab-icons/receipt-filled.png') },
    web: true,
  },
  {
    name: 'settlement',
    labelKey: 'tabs.settlement',
    icon: { default: require('@/assets/tab-icons/wallet-regular.png'), selected: require('@/assets/tab-icons/wallet-filled.png') },
    web: true,
  },
  {
    name: 'menu',
    labelKey: 'tabs.menu',
    icon: { default: require('@/assets/tab-icons/menu-regular.png'), selected: require('@/assets/tab-icons/menu-filled.png') },
    web: true,
  },
] as const satisfies readonly {
  name: string;
  labelKey: `tabs.${string}`;
  icon: { default: number; selected: number };
  web: boolean;
}[];

/**
 * Android 탭 라벨 크기(sp): M3 내비게이션 바 라벨 = label-medium 12sp. 선택/비선택 같은 크기라 선택 시 글자가 커지며 흔들리지 않는다.
 *  react-native-screens 기본값도 12sp지만 Material 버전이 바뀌어도 사양이 유지되도록 명시한다.
 */
export const TAB_LABEL_FONT_SIZE = 12;

/** 탭 라우트 이름의 라벨 키. 모르는 이름(아직 탭 상태가 없을 때 등)은 첫 탭(홈): `NativeTabs`의 초기 탭과 같다. */
export function tabLabelKey(name: string | undefined) {
  return (TAB_ITEMS.find((tab) => tab.name === name) ?? TAB_ITEMS[0]).labelKey;
}
