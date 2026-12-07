import { AlertDialog, Text, TextButton } from '@expo/ui/jetpack-compose';

import { useTranslation } from '@/shared/i18n';
import { useAlertModal, useCloseAlertModal } from '@/shared/model/alert-modal-store';
import { useNativeColors } from '@/shared/theme';
import { NativeHost } from '@/shared/ui/native-host';
import { WORD_LINE_BREAK } from '@/shared/ui/native-text-style';

// `style`을 주면 M3 `AlertDialog`가 제목·본문에 깔아 주는 글꼴(LocalTextStyle)을 덮어쓰므로 M3 기본 typography를 같이 준다
// (없으면 제목이 본문 크기로 작게 보였다, 펼친 Fold 실측).
const DIALOG_TITLE = { typography: 'headlineSmall', lineBreak: WORD_LINE_BREAK } as const;
const DIALOG_TEXT = { typography: 'bodyMedium', lineBreak: WORD_LINE_BREAK } as const;

/**
 * 전역 알림 다이얼로그(Android): Jetpack Compose M3 `AlertDialog`. 앱의 다른 Compose UI와 같은 Material 3 모양이다
 * (RN `Alert`는 플랫폼 `android.app.AlertDialog`라 M3 테마를 따르지 않는다). 다이얼로그는 별도 창이라 `Host` 크기와 무관하다.
 * 바깥 탭·뒤로가기(`onDismissRequest`)는 취소와 같다.
 * 색은 앱 토큰으로 고정한다: Host seed에서 만든 M3 primary는 빨강 계열이라 [취소]와 파괴적 [확인](`danger`)이 둘 다 빨갛게 보여
 * 구분되지 않았다. 취소(dismiss)는 중립 `text`, 확인(confirm)은 파괴적이면 `danger`(M3 error 역할), 아니면 `actionText`. 배경은 `card`, 본문은 `secondaryText`.
 * 대비(WCAG, `card` 위, 라이트/다크): text 16.7/14.35, danger 6.57/6.80, actionText 6.31/7.18, secondaryText 6.0/7.43.
 * 다크 `action`은 `card` 위 3.40이라 텍스트 버튼에 쓰지 않는다.
 */
export function AlertModalHost() {
  const { t } = useTranslation();
  const alert = useAlertModal();
  const close = useCloseAlertModal();
  const { card, text, secondaryText, danger, actionText } = useNativeColors();

  if (!alert.isOpen) return null;

  const cancel = () => {
    close();
    alert.onCancel?.();
  };
  const confirm = () => {
    close();
    alert.onConfirm();
  };

  return (
    <NativeHost>
      <AlertDialog
        onDismissRequest={cancel}
        colors={{ containerColor: card, titleContentColor: text, textContentColor: secondaryText }}>
        <AlertDialog.Title>
          <Text style={DIALOG_TITLE}>{alert.title}</Text>
        </AlertDialog.Title>
        {alert.description ? (
          <AlertDialog.Text>
            <Text style={DIALOG_TEXT}>{alert.description}</Text>
          </AlertDialog.Text>
        ) : null}
        <AlertDialog.DismissButton>
          <TextButton onClick={cancel} colors={{ contentColor: text }}>
            <Text>{alert.cancelLabel ?? t('common.cancel')}</Text>
          </TextButton>
        </AlertDialog.DismissButton>
        <AlertDialog.ConfirmButton>
          <TextButton onClick={confirm} colors={{ contentColor: alert.destructive ? danger : actionText }}>
            <Text>{alert.confirmLabel}</Text>
          </TextButton>
        </AlertDialog.ConfirmButton>
      </AlertDialog>
    </NativeHost>
  );
}
