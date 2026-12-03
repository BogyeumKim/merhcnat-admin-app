import { Switch } from '@expo/ui';

import type { NativeSwitchProps } from './native-switch.types';

/**
 * 켜기/끄기 스위치(라벨 + 스위치 한 행). 화면은 `@expo/ui` `Switch` 대신 이것을 쓴다(브랜드 색 정책이 여기에 모인다).
 * iOS(이 기본 파일): SwiftUI `Toggle`. 켜진 색은 `NativeHost`의 `seedColor`(action)가 SwiftUI tint로 이미 입힌다.
 * Android는 `native-switch.android.tsx`(Material 3 `Switch`에 브랜드 색 명시).
 */
export function NativeSwitch({ value, onValueChange, label, disabled, testID }: NativeSwitchProps) {
  return <Switch testID={testID} label={label} value={value} disabled={disabled} onValueChange={onValueChange} />;
}
