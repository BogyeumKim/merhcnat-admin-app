import { StyleSheet, View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { useNativeColors } from '@/shared/theme';

import { icons } from '../icons';
import { LoadingOverlay } from '../loading-overlay';
import { NativeButton } from '../native-button';
import { NativeFormScroll } from '../native-form-scroll';
import { NativeHost } from '../native-host';
import { StatusHeader } from '../status-header';

/** 실패 원인 묶음: 연결 실패(`network:*`)와 그 밖(문서 HTTP 오류, 준비 시간 초과 = 서버·웹 쪽 문제). 문구만 다르다. */
export type WebFailure = 'network' | 'server';

/**
 * WebView 위를 덮는 네이티브 상태 화면. 로딩은 `LoadingOverlay`(0.3초 뒤 스피너, 5초 뒤 안내 한 줄. 웹 화면 모양을 흉내 낸 스켈레톤은 웹 배포와 어긋나므로 두지 않는다),
 * 실패는 중립 상태 헤더(어느 화면인지 밝힌 제목 + 원인별 문장, 탓하지 않음) + [다시 시도](`secondary`, 2026-12-06). 배경은 웹과 같은 `canvas`라 웹이 그려질 때 색이 튀지 않는다.
 */
export function WebScreenStatus({ failure, failureTitle, onRetry }: { failure: WebFailure | null; failureTitle: string; onRetry: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

  if (failure === null) return <LoadingOverlay label={t('web.loading')} background={colors.canvas} />;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas }]}>
      <NativeHost fill>
        <NativeFormScroll bottomInset={0}>
          <StatusHeader
            icon={failure === 'network' ? icons.offline : icons.maintenance}
            tone="indigo"
            title={failureTitle}
            body={failure === 'network' ? t('web.loadFailedMessage') : t('web.loadFailedLater')}
          />
          <NativeButton testID="web-retry" variant="secondary" label={t('common.retry')} onPress={onRetry} />
        </NativeFormScroll>
      </NativeHost>
    </View>
  );
}
