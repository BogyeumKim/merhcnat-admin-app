import { useNavigation } from 'expo-router';
import { useEffect } from 'react';

import { useWindowLayout } from '@/shared/theme';

/**
 * 단계별 시트 높이: 선택 단계(기기 확인, 받을 곳 선택, 연락처 없음)는 화면을 채우지 않고, 코드 단계는 키보드에 맞춰 커진다.
 * 창이 낮거나 분할 창·큰 글꼴이면(`prefersFullSheet`, 예: 펼친 iPhone Duo 가로 669pt) 부분 높이에서는 세 번째 카드가
 * 하단 "닫기" 뒤로 가려지므로 전체 높이로 띄운다. 'fitToContents'는 쓰지 않는다: 시트 내용(`SheetFormScreen`)이
 * 스크롤 + 하단 고정 버튼으로 창을 채우는 구조라 고유 높이가 없다. Android는 부분 높이에서 footer가 화면 밖에 놓이므로 코드 단계는 항상 `[1]`.
 */
const CHOICE_DETENTS = [0.72];
const CODE_DETENTS = process.env.EXPO_OS === 'android' ? [1] : [0.7, 1];

/**
 * 인증번호 단계(로그인 인증 시트, 생체 등록 본인 확인)가 자기 시트 detent를 정한다. 최대 높이도 창 맨 위까지 올리지 않는다
 * (`fullSheetDetent`, `.claude/rules/adaptive-layout.md` 시트 높이). `enabled`가 거짓이면 라우트 기본값을 건드리지 않는다
 * (등록 제안 시트는 본인 확인으로 바뀔 때만 켠다). 의존성은 원시 값만 둔다: 배열을 렌더에서 만들면 `setOptions`가 반복된다.
 */
export function useCodeSheetDetents(codeStep: boolean, enabled = true) {
  const navigation = useNavigation();
  const { prefersFullSheet, fullSheetDetent } = useWindowLayout();

  useEffect(() => {
    if (!enabled) return;
    const detents = prefersFullSheet ? [fullSheetDetent] : codeStep ? CODE_DETENTS : CHOICE_DETENTS;
    navigation.setOptions({ sheetAllowedDetents: detents });
  }, [navigation, prefersFullSheet, fullSheetDetent, codeStep, enabled]);
}
