import { StyleSheet, View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useNativeColors } from '@/shared/theme';

import { NativeButton } from '../native-button';
import { NativeFormScroll } from '../native-form-scroll';
import { NativeHost } from '../native-host';
import { NativeText } from '../native-text';
import { Spinner } from '../spinner';

const SPINNER_SIZE = 28;

/**
 * WebView 위를 덮는 네이티브 상태 화면. 로딩은 가운데 작은 스피너만(웹 화면 모양을 흉내 낸 스켈레톤은 웹 배포와 어긋나므로 두지 않는다),
 * 실패는 원인을 탓하지 않는 문장 + [다시 시도]. 배경은 웹과 같은 `canvas`라 웹이 그려질 때 색이 튀지 않는다.
 */
export function WebScreenStatus({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

  if (!failed) {
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('web.loading')}
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }]}>
        {/* 내용 크기를 따르는 Host는 가운데 정렬 부모 안에서 크기가 0이 된다(Android 실측): 고정 크기 상자를 채운다. */}
        <View style={{ width: SPINNER_SIZE, height: SPINNER_SIZE }}>
          <NativeHost fill>
            <Spinner color={colors.secondaryText} size={SPINNER_SIZE} />
          </NativeHost>
        </View>
      </View>
    );
  }

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas }]}>
      <NativeHost fill>
        <NativeFormScroll bottomInset={0}>
          <NativeText variant="title">{t('web.loadFailedTitle')}</NativeText>
          <NativeText tone="secondary">{t('web.loadFailedMessage')}</NativeText>
          <NativeButton testID="web-retry" label={t('common.retry')} onPress={onRetry} />
        </NativeFormScroll>
      </NativeHost>
    </View>
  );
}
