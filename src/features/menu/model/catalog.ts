import type { Capabilities } from '@/features/auth';

/**
 * 앱의 기능 카탈로그를 카테고리별로 묶은 것("전체 메뉴" 화면이 모든 카테고리를 보여줌). 각 항목이 WebView/네이티브 화면을 열기 전까지 `id`는 임시 화면의 라우트 파라미터이기도 하다.
 * `requires`는 항목에 필요한 권한이다(지금 이 값으로 거르는 네이티브 화면은 없다: 전체메뉴는 웹이 그린다).
 */
export type MenuItemId =
  | 'manualPay'
  | 'smsPay'
  | 'prepay'
  | 'transactions'
  | 'failedTransactions'
  | 'stores'
  | 'deposits'
  | 'vatReport'
  | 'preferredBusiness'
  | 'notices'
  | 'faq'
  | 'benefits'
  | 'settings';

type MenuCategoryId = 'payment' | 'lookup' | 'settlement' | 'support' | 'account';

type MenuItemSpec = {
  id: MenuItemId;
  requires?: keyof Pick<Capabilities, 'canPay' | 'canLookUpPreferredBusiness'>;
};

type MenuCategorySpec = { id: MenuCategoryId; items: readonly MenuItemSpec[] };

export const MENU_CATALOG: readonly MenuCategorySpec[] = [
  {
    id: 'payment',
    items: [
      { id: 'manualPay', requires: 'canPay' },
      { id: 'smsPay', requires: 'canPay' },
      { id: 'prepay', requires: 'canPay' },
    ],
  },
  {
    id: 'lookup',
    items: [
      { id: 'transactions' },
      { id: 'failedTransactions' },
      { id: 'stores' },
      { id: 'preferredBusiness', requires: 'canLookUpPreferredBusiness' },
    ],
  },
  { id: 'settlement', items: [{ id: 'deposits' }, { id: 'vatReport' }] },
  { id: 'support', items: [{ id: 'notices' }, { id: 'benefits' }, { id: 'faq' }] },
  { id: 'account', items: [{ id: 'settings' }] },
];
