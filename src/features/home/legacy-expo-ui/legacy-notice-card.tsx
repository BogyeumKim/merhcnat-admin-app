import { Column, Icon, Row } from '@expo/ui';

import { openMenuItem } from '@/features/menu';
import { openWebTab, WEB_PATHS } from '@/features/web-tabs';
import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { Divider } from '@/shared/ui/divider';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { icons } from '@/shared/ui/icons';
import { NativeText } from '@/shared/ui/native-text';
import { pressableA11y } from '@/shared/ui/pressable-a11y';

import { HomeCard } from './legacy-home-card';

/** 공지 카드의 한 행: 작은 태그 칩, 문구, 쉐브론. */
function TagRow({ tag, text, testID, onPress }: { tag: string; text: string; testID: string; onPress: () => void }) {
  const colors = useNativeColors();

  return (
    <Row
      testID={testID}
      alignment="center"
      spacing={spacing.sm + spacing.xs}
      onPress={onPress}
      modifiers={pressableA11y(`${tag}, ${text}`)}
      style={{ width: '100%', paddingVertical: spacing.sm + spacing.xs }}>
      <Column style={{ paddingVertical: spacing.xxs, paddingHorizontal: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.tonal }}>
        <NativeText variant="caption">{tag}</NativeText>
      </Column>
      <Column modifiers={FILL_ROW}>
        <NativeText variant="body">{text}</NativeText>
      </Column>
      <Icon name={icons.chevronRight} size={18} color={colors.secondaryText} />
    </Row>
  );
}

/** 최신 공지(누르면 웹 전체메뉴의 그 공지)와 이번 달 카드 무이자 혜택을 한 장의 카드에 행 하나씩. 행 사이는 다른 목록 카드와 같은 `Divider`. */
export function NoticeCard({ latestNotice }: { latestNotice?: { id: string; title: string } | null }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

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
          <Divider color={colors.separator} />
        </>
      ) : null}
      <TagRow tag={t('home.benefitTag')} text={t('home.benefitTitle')} testID="home-benefits" onPress={() => openMenuItem('benefits')} />
    </HomeCard>
  );
}
