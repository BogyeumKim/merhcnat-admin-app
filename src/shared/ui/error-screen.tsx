import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '@/shared/i18n';
import { useScreenTopInset } from '@/shared/lib/use-screen-top-inset';
import { CONTENT_WIDTHS, useNativeColors, useSidePadding } from '@/shared/theme';

import { icons } from './icons';
import { NativeButton } from './native-button';
import { NativeFormScroll } from './native-form-scroll';
import { NativeHost } from './native-host';
import { NativeText } from './native-text';
import { StatusHeader } from './status-header';

type ErrorScreenProps = {
  /** 이미 번역된 사용자용 메시지. */
  message?: string;
  onRetry?: () => void;
  /** 문의용 오류 코드(Sentry 이벤트 ID 앞 8글자). 보낸 이벤트가 있을 때만 보인다. 길게 눌러 복사할 수 있다. */
  supportCode?: string;
};

/** 크래시와 복구 불가 오류용 전체 화면 대체 UI(중립 상태 헤더 + `secondary` [다시 시도], 웹 실패 화면과 같은 모양). 네이티브로 스크롤하므로 어떤 글자 크기에서도 잘리지 않는다. */
export function ErrorScreen({ message, onRetry, supportCode }: ErrorScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const topInset = useScreenTopInset();
  const native = useNativeColors();
  const sidePadding = useSidePadding(CONTENT_WIDTHS.form);

  return (
    // 좌우 패딩은 다른 화면 셸과 같은 `useSidePadding`(본문은 `FormColumn` 폼 폭): 한쪽 띠 아래로 들어가지 않고, 여유가 있으면 화면 가운데.
    <View style={{ flex: 1, backgroundColor: native.background, paddingTop: topInset, ...sidePadding }}>
      <NativeHost fill>
        <NativeFormScroll bottomInset={insets.bottom}>
          <StatusHeader icon={icons.maintenance} tone="indigo" title={t('errors.screenTitle')} body={message ?? t('errors.UNKNOWN')} />
          {supportCode ? (
            <NativeText variant="subhead" tone="secondary" selectable>
              {t('errors.supportCode', { code: supportCode })}
            </NativeText>
          ) : null}
          {onRetry ? <NativeButton variant="secondary" label={t('common.retry')} onPress={onRetry} /> : null}
        </NativeFormScroll>
      </NativeHost>
    </View>
  );
}
