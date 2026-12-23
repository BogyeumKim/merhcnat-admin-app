import { Column, RNHostView, Row } from '@expo/ui';

import { useStoreIdentity } from '@/features/home';
import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { DecorativeIcon } from '@/shared/ui/decorative-icon';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { IconBadge } from '@/shared/ui/icon-badge';
import { icons } from '@/shared/ui/icons';
import { DISCLOSURE_SIZE } from '@/shared/ui/list-row-metrics';
import { NativeText } from '@/shared/ui/native-text';
import { PressableBox } from '@/shared/ui/pressable-box';

/** 설정 맨 위 계정 카드(토스 설정의 프로필 줄): 가맹점 이름과 범위. 누르면 웹 가맹점 정보. 홈이 이미 받은 값만 쓴다. */
export function AccountCard() {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const store = useStoreIdentity();

  return (
    <PressableBox
      testID="settings-account"
      onPress={store.open}
      label={[store.title, store.subtitle, t('home.openMerchantInfo')].filter((part, index, parts) => parts.indexOf(part) === index).join(', ')}
      style={{ width: '100%', padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.card }}>
      {/* 폭은 `FILL_ROW` 글 열이 채운다(퍼센트는 iOS 버튼 라벨 안에서 풀리지 않음). */}
      <Row alignment="center" spacing={spacing.md}>
        <RNHostView matchContents>
          <IconBadge icon="store" size="xl" />
        </RNHostView>
        <Column spacing={spacing.xxs} modifiers={FILL_ROW}>
          <NativeText variant="figure">{store.title}</NativeText>
          <NativeText variant="subhead" tone="secondary">
            {store.subtitle}
          </NativeText>
        </Column>
        <DecorativeIcon name={icons.chevronRight} size={DISCLOSURE_SIZE} color={colors.secondaryText} />
      </Row>
    </PressableBox>
  );
}
