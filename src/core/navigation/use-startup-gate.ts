import { usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { checkDeviceSecurity, type DeviceSecurityVerdict, isUsbDebuggingBlocked } from '@/features/app-status';
import { prepareDeviceIntegrity } from '@/features/auth';
import { type BlockingRoute, insecureDeviceRoute, usbDebuggingRoute } from '@/shared/api/blocking-error-route';

import { showBlockingScreen } from './route-blocking-error';

/** 앱 실행은 항상 로그아웃 상태라(토큰은 메모리 전용) 시작 화면은 로그인 화면으로 정해진다. */
const STARTUP_PATH = '/sign-in';
/** 시작 화면이 끝내 로그인 화면이 아니어도(예상 밖 경로) 차단 화면을 띄우기까지 기다리는 상한. */
const SETTLE_TIMEOUT_MS = 1000;

/** 시작 검사 결과로 띄울 차단 화면. 루팅·탈옥이 USB 디버깅보다 먼저다(끌 수 없는 쪽). */
function startupBlock(verdict: DeviceSecurityVerdict): BlockingRoute | null {
  if (verdict === 'insecure') return insecureDeviceRoute();
  return isUsbDebuggingBlocked() ? usbDebuggingRoute() : null;
}

/**
 * 네이티브 스플래시를 시작 검사(기기 보안, USB 디버깅)가 끝날 때까지 유지한다(`preventAutoHideAsync`는 루트 레이아웃 모듈에서 호출).
 * 막아야 하면 차단 화면을 로그인 화면 위에 띄운 뒤 스플래시를 내려 로그인 화면이 비치지 않게 한다.
 * 검사는 상한(1.5초)이 있어 멈춰도 앱 시작을 막지 않는다(그때는 서버 무결성이 판단).
 * 시작 뒤에는 포그라운드 복귀마다 USB 디버깅만 다시 본다(실행 중에 켠 경우. 설정 값 두 개 읽기라 저렴).
 *
 * 차단 화면은 시작 경로가 로그인 화면으로 정해진 뒤에 띄운다: 첫 경로 `/`는 로그인 후 그룹(`Stack.Protected`)이라 Expo Router가
 * 이어서 로그인 화면으로 보내는데, 그 전에 `push`하면 로그인 화면이 차단 화면 위에 쌓였다(Galaxy Fold, 2026-11-29).
 */
export function useStartupGate() {
  const pathname = usePathname();
  // `undefined` = 검사 중, `null` = 막지 않음.
  const [block, setBlock] = useState<BlockingRoute | null | undefined>(undefined);
  const [settleExpired, setSettleExpired] = useState(false);
  const finished = useRef(false);

  useEffect(() => {
    // 로그인 때 서버로 보낼 무결성 증명의 준비(Play Integrity)를 시작 검사와 함께 미리 시작한다. 결과를 기다리지 않는다.
    prepareDeviceIntegrity();
    checkDeviceSecurity()
      .catch((): DeviceSecurityVerdict => 'unknown')
      .then((verdict) => setBlock(startupBlock(verdict)));
  }, []);

  useEffect(() => {
    if (!block) return;
    const timer = setTimeout(() => setSettleExpired(true), SETTLE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [block]);

  const ready = block !== undefined && (block === null || pathname === STARTUP_PATH || settleExpired);

  useEffect(() => {
    if (!ready || finished.current) return;
    finished.current = true;
    if (block) showBlockingScreen(block);
    // 이동이 커밋되어 차단 화면이 그려진 다음 프레임에 내린다.
    requestAnimationFrame(() => {
      SplashScreen.hideAsync();
    });
  }, [ready, block]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      // 이미 그 화면이면 `showBlockingScreen`이 다시 이동하지 않는다.
      if (state === 'active' && finished.current && isUsbDebuggingBlocked()) showBlockingScreen(usbDebuggingRoute());
    });
    return () => subscription.remove();
  }, []);
}
