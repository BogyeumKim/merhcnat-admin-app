import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { AppPressable } from '@/shared/ui/app-pressable';
import { AppText, NAME_LINES } from '@/shared/ui/app-text';
import { IconBadge } from '@/shared/ui/icon-badge';
import { icons } from '@/shared/ui/icons';
import { DISCLOSURE_SIZE } from '@/shared/ui/list-row-metrics';

import { CARD_INSET, ROW_PADDING } from './home-card';

export type NoticeRowView = {
  /** 위 범주 글자("카드사 무이자"). */
  label: string;
  /** 공지 제목, 빈 상태 문구 또는 "-". 없으면 불러오는 중(같은 높이의 막대). */
  text?: string;
  /** 스크린 리더가 `text` 대신 읽을 문장("-" → "불러오지 못함"). */
  spoken?: string;
  /** 볼 것이 있을 때만: 웹 전체메뉴 탭의 그 화면. 없으면 누를 수 없는 행(쉐브론 없음). */
  onPress?: () => void;
};

/**
 * 홈 공지 배너: 공지 범주 색(amber)의 옅은 면 위에 오늘 무이자 할부가 되는 카드사 수를 크게, 안쪽 흰 면에 최근 공지 한 줄(SOL 포인트 카드의 안쪽 카드).
 * 모든 계정·데이터 상태에서 두 줄이 그대로다: 로딩은 제목 자리에 막대, 실패는 "-", 공지가 없으면 짧은 문구(누를 수 없음).
 */
export function NoticesCard({ interestFree, latest }: { interestFree: NoticeRowView; latest: NoticeRowView }) {
  const { t } = useTranslation();
  const colors = useNativeColors();

  return (
    <View
      testID="home-notices"
      accessibilityLabel={t('home.noticesTitle')}
      style={{ borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden', padding: spacing.sm, gap: spacing.xs, backgroundColor: colors.categoryAmberSurface }}>
      <NoticeRow testID="home-notice-interest-free" row={interestFree} banner />
      <View style={{ borderRadius: radius.sm, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.card }}>
        <NoticeRow testID="home-notice-general" row={latest} />
      </View>
    </View>
  );
}

function NoticeRow({ row, testID, banner = false }: { row: NoticeRowView; testID: string; banner?: boolean }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const loading = row.text === undefined;
  const label = `${row.label}, ${loading ? t('home.loading') : (row.spoken ?? row.text)}`;
  const content = (
    <>
      {banner ? <IconBadge icon="notice" size={48} onWash /> : null}
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="caption" tone="secondary">
          {row.label}
        </AppText>
        <View>
          {/* 로딩 중에도 글자 한 줄 높이를 잡아 둔다(글꼴 배율을 따름): 받은 뒤 행 높이가 그대로다. */}
          <AppText variant={banner ? 'headline' : 'subhead'} numberOfLines={banner ? undefined : NAME_LINES} style={loading ? { opacity: 0 } : undefined}>
            {row.text ?? ' '}
          </AppText>
          {loading ? (
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '70%', justifyContent: 'center' }}>
              <View style={{ height: 14, borderRadius: radius.sm, borderCurve: 'continuous', backgroundColor: colors.separator }} />
            </View>
          ) : null}
        </View>
      </View>
      {row.onPress ? <AppIcon name={icons.chevronRight} size={DISCLOSURE_SIZE} color={colors.secondaryText} /> : null}
    </>
  );
  // 바깥 여백 8 + 안쪽 12 = 다른 카드의 글자 세로줄(20).
  const style = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    paddingVertical: ROW_PADDING,
    paddingHorizontal: CARD_INSET - spacing.sm,
    borderRadius: radius.sm,
    overflow: 'hidden',
  } as const;

  return row.onPress ? (
    <AppPressable testID={testID} label={label} onPress={row.onPress} style={style}>
      {content}
    </AppPressable>
  ) : (
    <View testID={testID} accessible accessibilityLabel={label} style={style}>
      {content}
    </View>
  );
}
