import { Column } from '@expo/ui';
import { Redirect } from 'expo-router';

import { useTranslation } from '@/shared/i18n';
import { useBlockBackButton } from '@/shared/lib/use-block-back-button';
import { blockingFallbackHref } from '@/shared/model/blocking-payload';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { BlockingScreenLayout } from '@/shared/ui/blocking-screen-layout';
import { DecorativeIcon } from '@/shared/ui/decorative-icon';
import { FitRow } from '@/shared/ui/fit-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';

import { useUpdateRequired } from '../hooks/use-update-required';

/**
 * 업데이트 전까지 앱을 막는다(`UPDATE_REQUIRED`, 디자인 1-12). "지금 1.0.0 → 최신 1.1.0" 카드와 [업데이트하기](스토어)뿐이며
 * 건너뛰기가 없다. 스토어에서 돌아오면 버전을 다시 확인한다. Android 뒤로가기는 앱 종료. 동작은 `useUpdateRequired`.
 */
export default function UpdateRequiredScreen() {
  const { t } = useTranslation();
  const { isInternal, current, required, update } = useUpdateRequired();

  useBlockBackButton(true, 'exit');

  if (!isInternal) return <Redirect href={blockingFallbackHref()} />;

  return (
    <BlockingScreenLayout
      icon={icons.appUpdate}
      tone="teal"
      title={t('updateRequired.title')}
      description={t('updateRequired.body')}
      details={<VersionCompare current={current} required={required} />}
      primaryAction={{ testID: 'update-store', label: t('updateRequired.action'), onPress: update }}
    />
  );
}

const CARD_PADDING = spacing.md + spacing.xs;

/**
 * "지금 1.0.0 → 최신 1.1.0" 카드. 한 줄에 들어가지 않으면(큰 글꼴·좁은 창) `FitRow`가 위아래로 쌓는다(글꼴 배율로 분기하지 않음).
 */
function VersionCompare({ current, required }: { current: string; required: string | undefined }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const card = { width: '100%' as const, padding: CARD_PADDING, borderRadius: radius.lg, backgroundColor: colors.infoSurface };

  return (
    <Column alignment="center" style={card}>
      <FitRow spacing={spacing.md} stackedSpacing={spacing.xs}>
        <NativeText variant="subhead" tone="secondary" tabular>
          {t('updateRequired.current', { version: current })}
        </NativeText>
        {required ? <DecorativeIcon name={icons.arrowRight} size={16} color={colors.secondaryText} /> : null}
        {required ? (
          <NativeText variant="label" tabular>
            {t('updateRequired.latest', { version: required })}
          </NativeText>
        ) : null}
      </FitRow>
    </Column>
  );
}
