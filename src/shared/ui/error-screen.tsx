import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '@/shared/i18n';
import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { useNativeColors, useWindowLayout } from '@/shared/theme';

import { icons } from './icons';
import { NativeButton } from './native-button';
import { NativeFormScroll } from './native-form-scroll';
import { NativeHost } from './native-host';
import { StatusHeader } from './status-header';

type ErrorScreenProps = {
  /** 이미 번역된 사용자용 메시지. */
  message?: string;
  onRetry?: () => void;
};

/** 크래시와 복구 불가 오류용 전체 화면 대체 UI(중립 상태 헤더 + `secondary` [다시 시도], 웹 실패 화면과 같은 모양). 네이티브로 스크롤하므로 어떤 글자 크기에서도 잘리지 않는다. */
export function ErrorScreen({ message, onRetry }: ErrorScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const topInset = useScreenTopInset();
  const native = useNativeColors();
  const { sideInset } = useWindowLayout();

  return (
    // 좌우 safe area는 다른 화면 셸(`PlainFormScreen` 등)과 같이 양쪽 같은 값: 가로 Duo의 한쪽 띠 아래로 내용이 들어가지 않게.
    <View style={{ flex: 1, backgroundColor: native.background, paddingTop: topInset, paddingHorizontal: sideInset }}>
      <NativeHost fill>
        <NativeFormScroll bottomInset={insets.bottom}>
          <StatusHeader icon={icons.error} title={t('errors.screenTitle')} body={message ?? t('errors.UNKNOWN')} />
          {onRetry ? <NativeButton variant="secondary" label={t('common.retry')} onPress={onRetry} /> : null}
        </NativeFormScroll>
      </NativeHost>
    </View>
  );
}
