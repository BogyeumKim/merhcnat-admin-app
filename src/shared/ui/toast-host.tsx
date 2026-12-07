import { Toaster } from 'sonner-native';

import { radius, useNativeColors } from '@/shared/theme';

/**
 * 앱 루트에 한 번만 마운트한다 (`GestureHandlerRootView` 안). 상단 위치라 토스트가 키보드와 탭바를 가리지 않으며,
 *  동시에 최대 3개까지 보이고 시스템 글자 크기에 맞춰 커진다.
 * 모양: 중립 반전 알약(라이트는 어두운 `ink` 바탕 + 밝은 글자, 다크는 반대, 2026-12-06). 상태는 작은 아이콘만 색을 띤다(`invert`가
 *  아이콘 색을 반전 바탕에 맞춘다). 색 배경(`richColors`)·닫기 버튼은 두지 않는다(토스·iOS 시스템 배너처럼 저절로 사라지고 밀어서 닫음).
 */
export function ToastHost() {
  const colors = useNativeColors();
  const onInk = { color: colors.canvas };

  return (
    <Toaster
      theme="system"
      invert
      position="top-center"
      visibleToasts={3}
      autoWiggleOnUpdate="always"
      toastOptions={{
        style: { backgroundColor: colors.ink, borderColor: colors.ink, borderRadius: radius.xl, borderCurve: 'continuous' },
        titleStyle: onInk,
        descriptionStyle: onInk,
      }}
    />
  );
}
