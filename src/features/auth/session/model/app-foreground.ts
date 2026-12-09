import { sessionIdleMillis } from '@/shared/api/session-activity';
import { SESSION_IDLE_MS } from '@/shared/config/session';

import { resyncDevicePushIfChanged } from './device-push';
import { isSignedInNow, signOutLocally } from './session-store';
import { refreshBiometricStatus } from '../../biometric/model/biometric-status';

/**
 * 앱이 포그라운드로 돌아왔을 때(AppState `active`) 쿼리 refetch보다 먼저 부른다(`core/providers/query-provider.tsx`).
 * 1. 마지막 활동(앱·웹 API 성공)에서 서버 유휴 시간(15분)이 지났으면 요청을 보내기 전에 로컬 로그아웃하고 만료 안내를 띄운다
 *    (401 `SESSION_EXPIRED`와 같은 경로). 판단의 주체는 서버이며, 이전 사용자의 화면이 다시 보이지 않게 하는 보안 조치다.
 * 2. 아직 로그인 상태면 알림 권한이 바뀌었을 때만 서버에 다시 반영한다(권한 요청 없음).
 * 3. 생체 상태(`biometric-status`)를 다시 읽는다: 기기 설정에서 지문·얼굴을 지우거나 추가하고 돌아오면 가용성이 바뀐다
 *    (열려 있는 설정 화면·행이 따라간다. 키 무효화 자체는 프롬프트 없이 알 수 없어 다음 로그인 생체 단계에서 감지된다).
 */
export function handleAppForeground() {
  if (!isSignedInNow()) return;
  if (sessionIdleMillis() >= SESSION_IDLE_MS) {
    signOutLocally('expired');
    return;
  }
  void resyncDevicePushIfChanged();
  void refreshBiometricStatus();
}
