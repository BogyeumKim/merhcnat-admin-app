export type NativeSwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** 스위치 왼쪽 문구. 행 전체가 눌리는 영역이 된다(접근성 역할 switch). */
  label: string;
  disabled?: boolean;
  testID?: string;
};
