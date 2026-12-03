/**
 * 하단 탭 바에 가려지는 높이(탭 화면 콘텐츠 아래 끝에 더할 여백).
 * iOS(이 기본 파일): 0. 탭 바(Liquid Glass) 뒤로 내용이 흐르고 스크롤 뷰가 하단 safe area만큼 스스로 인셋한다
 * (`contentInsetAdjustmentBehavior="automatic"`, `NativeTabs`의 자동 인셋). Android는 `use-tab-bar-inset.android.ts`.
 */
export function useTabBarInset(): number {
  return 0;
}
