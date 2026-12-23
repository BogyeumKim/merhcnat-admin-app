import type { NativeStackNavigationOptions } from 'expo-router';

/** 네이티브 헤더의 뒤로 화살표(iOS, 기본): 시스템 뒤로 버튼에 앱 아이콘(`icons.back`과 같은 Fluent 그림)만 넣는다. 색은 헤더가 입힌다. */
export const HEADER_BACK: NativeStackNavigationOptions = {
  headerBackIcon: { type: 'image', source: require('@/assets/header-icons/back.png') },
};
