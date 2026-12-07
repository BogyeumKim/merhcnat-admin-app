import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';

import { AppText } from './app-text';
import { NativeHost } from './native-host';
import { Spinner } from './spinner';

const SPINNER_SIZE = 28;
/** 이보다 빨리 끝나는 로딩에는 스피너를 보이지 않는다(깜박임 방지, Material·NN/g의 0.3초 기준). */
const SHOW_AFTER_MS = 300;
/** 이만큼 걸리면 "조금만 기다려 주세요"를 더한다(NN/g: 수 초를 넘는 대기는 진행 중임을 말로 알린다). */
const SLOW_AFTER_MS = 5000;

type Stage = 'hidden' | 'spinner' | 'slow';

/**
 * 화면을 덮는 로딩 표시: 처음 0.3초는 바탕만, 그 뒤 가운데 스피너, 5초가 지나면 스피너 아래 "조금만 기다려 주세요".
 * 웹 탭 로딩(`WebScreenStatus`)과 본인 확인 시트의 흐름 준비(`BiometricStepUpScreen`)가 쓴다. 스크린 리더는 처음부터 `label`을 읽는다.
 */
export function LoadingOverlay({ label, background }: { label: string; background: string }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const [stage, setStage] = useState<Stage>('hidden');

  useEffect(() => {
    const show = setTimeout(() => setStage('spinner'), SHOW_AFTER_MS);
    const slow = setTimeout(() => setStage('slow'), SLOW_AFTER_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(slow);
    };
  }, []);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={[StyleSheet.absoluteFill, { backgroundColor: background, alignItems: 'center', justifyContent: 'center', gap: spacing.md }]}>
      {stage === 'hidden' ? null : (
        // 내용 크기를 따르는 Host는 가운데 정렬 부모 안에서 크기가 0이 된다(Android 실측): 고정 크기 상자를 채운다.
        <View style={{ width: SPINNER_SIZE, height: SPINNER_SIZE }}>
          <NativeHost fill>
            <Spinner color={colors.secondaryText} size={SPINNER_SIZE} />
          </NativeHost>
        </View>
      )}
      {stage === 'slow' ? (
        <AppText variant="subhead" tone="secondary" center style={{ paddingHorizontal: spacing.lg }}>
          {t('common.slowLoading')}
        </AppText>
      ) : null}
    </View>
  );
}
