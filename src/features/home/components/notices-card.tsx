import { Fragment } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';
import { DISCLOSURE_SIZE } from '@/shared/ui/list-row-metrics';

import { CardTitle, HomeCard, ROW_PADDING, RowDivider } from './home-card';

export type NoticeRowView = {
  /** 공지 범주: `installment` 카드사 무이자 할부 안내, `general` 최근 공지. */
  key: 'installment' | 'general';
  /** 행 앞 범주 이름표("카드사 무이자"). */
  label: string;
  /** 공지 제목, 빈 상태 문구 또는 "-". 없으면 불러오는 중(같은 높이의 막대). */
  text?: string;
  /** 스크린 리더가 `text` 대신 읽을 문장("-" → "불러오지 못함"). */
  spoken?: string;
  /** 공지가 있을 때만: 웹 전체메뉴 탭의 그 공지. 없으면 누를 수 없는 행(쉐브론 없음). */
  onPress?: () => void;
};

/**
 * 홈 "공지" 카드: 카드사 무이자 할부 안내와 최근 공지를 한 줄씩(범주 이름표 + 제목 + 쉐브론, 토스·KB 홈의 공지 줄).
 * 모든 계정·데이터 상태에서 두 행이 그대로다: 로딩은 제목 자리에 막대, 실패는 "-", 공지가 없으면 짧은 빈 문구(누를 수 없음).
 * 제목은 큰 글꼴에서 줄바꿈되고 자르지 않는다.
 */
export function NoticesCard({ rows }: { rows: readonly NoticeRowView[] }) {
  const { t } = useTranslation();

  return (
    <HomeCard shape="list" gap={0} testID="home-notices">
      <CardTitle title={t('home.noticesTitle')} />
      {rows.map((row) => (
        <Fragment key={row.key}>
          <RowDivider />
          <NoticeRow row={row} />
        </Fragment>
      ))}
    </HomeCard>
  );
}

function NoticeRow({ row }: { row: NoticeRowView }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const loading = row.text === undefined;
  const label = `${row.label}, ${loading ? t('home.loading') : (row.spoken ?? row.text)}`;
  const content = (
    <>
      <View
        style={{
          paddingVertical: spacing.xxs,
          paddingHorizontal: spacing.sm,
          borderRadius: radius.sm,
          borderCurve: 'continuous',
          backgroundColor: colors.tonal,
        }}>
        <AppText variant="caption">{row.label}</AppText>
      </View>
      <View style={{ flex: 1 }}>
        {/* 로딩 중에도 글자 한 줄 높이를 잡아 둔다(글꼴 배율을 따름): 받은 뒤 행 높이가 그대로다. */}
        <AppText variant="body" tone={row.onPress ? 'default' : 'secondary'} style={loading ? { opacity: 0 } : undefined}>
          {row.text ?? ' '}
        </AppText>
        {loading ? (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '70%', justifyContent: 'center' }}>
            <View style={{ height: 14, borderRadius: radius.sm, borderCurve: 'continuous', backgroundColor: colors.separator }} />
          </View>
        ) : null}
      </View>
      {row.onPress ? <AppIcon name={icons.chevronRight} size={DISCLOSURE_SIZE} color={colors.secondaryText} /> : null}
    </>
  );
  const style = { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs, paddingVertical: ROW_PADDING } as const;

  return row.onPress ? (
    <AppPressable testID={`home-notice-${row.key}`} label={label} onPress={row.onPress} highlight style={style}>
      {content}
    </AppPressable>
  ) : (
    <View testID={`home-notice-${row.key}`} accessible accessibilityLabel={label} style={style}>
      {content}
    </View>
  );
}
