import { Column } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { useEqualHeights } from '@/shared/ui/equal-heights';
import { FitRow } from '@/shared/ui/fit-row';
import { ContentColumn } from '@/shared/ui/form-column';
import { NativeButton } from '@/shared/ui/native-button';
import { NativeHost } from '@/shared/ui/native-host';

type NoticeActionsProps = { onHideToday: () => void; onClose: () => void };

/**
 * 공지 시트의 하단 버튼 한 쌍: "오늘 하루 보지 않기"는 왼쪽 `tonal`, "닫기"(주 행동)는 오른쪽 `filled`(토스 시트 버튼 배치).
 * 반 폭에 한 줄로 들어가지 않으면(큰 글꼴, 긴 언어) `FitRow equalWidths`가 위아래로 쌓는다(`SupportContactButtons`와 같은 방식,
 * 쌓이면 "닫기"는 아래: iOS 시트·알림의 닫기·취소는 맨 아래). 폭은 다른 시트처럼 폼 폭까지(넓은 시트를 꽉 채우지 않는다).
 */
export function NoticeActions({ onHideToday, onClose }: NoticeActionsProps) {
  const { t } = useTranslation();
  const equal = useEqualHeights();

  return (
    <NativeHost>
      <ContentColumn spacing={0} paddingTop={spacing.sm} paddingBottom={spacing.md}>
        <FitRow equalWidths spacing={spacing.sm} stackedSpacing={spacing.sm}>
          <Column modifiers={equal.cellModifiers}>
            <NativeButton testID="notice-hide-today" variant="tonal" label={t('notices.hideToday')} equalHeight={equal.slot(0)} onPress={onHideToday} />
          </Column>
          <Column modifiers={equal.cellModifiers}>
            <NativeButton testID="notice-close" label={t('notices.close')} equalHeight={equal.slot(1)} onPress={onClose} />
          </Column>
        </FitRow>
      </ContentColumn>
    </NativeHost>
  );
}
