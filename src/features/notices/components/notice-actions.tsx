import { Column } from '@expo/ui';

import { useTranslation } from '@/shared/i18n';
import { spacing, useNativeColors } from '@/shared/theme';
import { Divider } from '@/shared/ui/divider';
import { useEqualHeights } from '@/shared/ui/equal-heights';
import { FitRow } from '@/shared/ui/fit-row';
import { NativeHost } from '@/shared/ui/native-host';
import { NativeText } from '@/shared/ui/native-text';
import { PressableBox } from '@/shared/ui/pressable-box';

type NoticeActionsProps = { onHideToday: () => void; onClose: () => void; bottomInset: number };

const CELL_PRESS = { width: '100%', paddingVertical: spacing.md } as const;

/**
 * 공지 시트의 하단 영역. 한국 앱 팝업처럼 헤어라인 아래 "오늘 하루 보지 않기"는 왼쪽에 차분한 톤으로, "닫기"(주 행동)는 오른쪽에
 * 더 강한 톤으로 반반 둔다. 반 폭에 한 줄로 들어가지 않으면(큰 글꼴, 긴 언어) `FitRow equalWidths`가 위아래로 쌓는다
 * (`SupportContactButtons`와 같은 방식, 쌓이면 "닫기"는 아래: iOS 시트·알림의 닫기·취소는 맨 아래). 칸 전체가 터치 영역이다.
 */
export function NoticeActions({ onHideToday, onClose, bottomInset }: NoticeActionsProps) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  const equal = useEqualHeights();

  return (
    <NativeHost>
      <Column style={{ width: '100%', paddingBottom: bottomInset }}>
        <Divider color={colors.tonal} />
        <FitRow equalWidths>
          <Column modifiers={equal.cellModifiers}>
            <PressableBox testID="notice-hide-today" alignment="center" onPress={onHideToday} style={CELL_PRESS}>
              <NativeText tone="secondary">{t('notices.hideToday')}</NativeText>
            </PressableBox>
          </Column>
          <Column modifiers={equal.cellModifiers}>
            <PressableBox testID="notice-close" alignment="center" onPress={onClose} style={CELL_PRESS}>
              <NativeText variant="headline">{t('notices.close')}</NativeText>
            </PressableBox>
          </Column>
        </FitRow>
      </Column>
    </NativeHost>
  );
}
