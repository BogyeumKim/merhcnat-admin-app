import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';
import { icons } from '@/shared/ui/icons';

import { HomeCard, IconBadge } from './legacy-home-card';
import { formatMonthDay } from '../../model/format';
import type { VatDeadline } from '../../model/vat-deadline';

/**
 * 부가세 신고 기간 안내(캐시노트·카카오페이 사장님플러스의 세금 일정 카드): 배지 + "부가세 신고" + 신고 종류·기한 + 오른쪽 D-n.
 * 남은 날은 큰 숫자 하나로만 강조하고 색으로 다그치지 않는다(기한이 다가와도 같은 색, 뜻은 글자로).
 * 누를 곳이 없는 안내 카드다(신고 자료 웹 경로가 아직 없다). 스크린 리더는 카드 전체를 한 문장으로 읽는다.
 * 빈 상태(기한 정보 없음): 같은 배지·제목에 "신고 일정 정보가 없어요", D-n 자리는 비운다(카드 높이는 같은 두 줄).
 */
export function VatDeadlineCard({ deadline }: { deadline: VatDeadline | null }) {
  const { t } = useTranslation();
  const detail = deadline
    ? t('home.vatDue', { period: t(`home.vatPeriod.${deadline.period}`), date: formatMonthDay(deadline.date) })
    : t('home.vatEmpty');
  const days = deadline ? (deadline.daysLeft === 0 ? t('home.vatDueToday') : t('home.vatDays', { days: deadline.daysLeft })) : null;
  const spokenDays = deadline
    ? deadline.daysLeft === 0
      ? t('home.vatDueTodayA11y')
      : t('home.vatDaysA11y', { days: deadline.daysLeft })
    : null;

  return (
    <HomeCard shape="row" testID="home-vat">
      <View
        accessible
        accessibilityLabel={[t('home.vatTitle'), detail, spokenDays].filter(Boolean).join(', ')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm + spacing.xs }}>
        <IconBadge icon={icons.taxDeadline} />
        {/* 제목·기한 | D-n. 한 줄에 들어가지 않으면 D-n이 아래 줄로 내려간다. */}
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm + spacing.xs }}>
          <View style={{ flexGrow: 1, gap: spacing.xxs }}>
            <AppText variant="headline">{t('home.vatTitle')}</AppText>
            <AppText variant="subhead" tone="secondary" tabular>
              {detail}
            </AppText>
          </View>
          {days ? (
            <AppText testID="home-vat-days" variant="figure" tabular>
              {days}
            </AppText>
          ) : null}
        </View>
      </View>
    </HomeCard>
  );
}
