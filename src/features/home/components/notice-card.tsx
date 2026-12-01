import { View } from 'react-native';

import { openMenuItem } from '@/features/menu';
import { openWebTab, WEB_PATHS } from '@/features/web-tabs';
import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

import { HomeCard, ROW_PADDING, RowDivider } from './home-card';

/** 공지 카드의 한 행: 작은 태그 칩, 문구(남는 폭에서 줄바꿈), 쉐브론. */
function TagRow({ tag, text, testID, onPress }: { tag: string; text: string; testID: string; onPress: () => void }) {
  const colors = useNativeColors();

  return (
    <AppPressable
      testID={testID}
      label={`${tag}, ${text}`}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs, paddingVertical: ROW_PADDING }}>
      <View
        style={{
          paddingVertical: spacing.xxs,
          paddingHorizontal: spacing.sm,
          borderRadius: radius.sm,
          borderCurve: 'continuous',
          backgroundColor: colors.tonal,
        }}>
        <AppText variant="caption">{tag}</AppText>
      </View>
      <AppText variant="body" style={{ flex: 1 }}>
        {text}
      </AppText>
      <AppIcon name={icons.chevronRight} size={18} color={colors.secondaryText} />
    </AppPressable>
  );
}

/** 최신 공지(누르면 웹 전체메뉴의 그 공지)와 이번 달 카드 무이자 혜택을 한 카드에 행 하나씩. */
export function NoticeCard({ latestNotice }: { latestNotice?: { id: string; title: string } | null }) {
  const { t } = useTranslation();

  return (
    <HomeCard shape="list" gap={0}>
      {latestNotice ? (
        <>
          <TagRow
            tag={t('home.noticeTag')}
            text={latestNotice.title}
            testID="home-notices"
            onPress={() => openWebTab(WEB_PATHS.notice(latestNotice.id))}
          />
          <RowDivider />
        </>
      ) : null}
      <TagRow tag={t('home.benefitTag')} text={t('home.benefitTitle')} testID="home-benefits" onPress={() => openMenuItem('benefits')} />
    </HomeCard>
  );
}
