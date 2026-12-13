import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { getAccountKey, useAccountKeyPending, useBiometricFollowUpPending } from '@/features/auth';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { openSheet } from '@/shared/lib/open-sheet';

import { getAcknowledgedIds } from '../model/acknowledged';
import { getHiddenTodayIds } from '../model/hidden-today';
import { requiredNoticesOf, sheetNoticesOf } from '../model/notice-queue';
import { markNoticeShown, wasNoticeShown } from '../model/shown-store';
import { usePopupNoticesData } from '../queries/use-popup-notices-data';

const SHEET_PATH = '/notice-popup';
const REQUIRED_PATH = '/notice-required';
/** 인증 시트가 사라지는 중에는 push가 무시되므로, 화면이 뜰 때까지 몇 번 재시도한다. */
const RETRY_MS = 1200;
const MAX_ATTEMPTS = 5;

type Step = 'required' | 'sheet' | 'done';

/**
 * 로그인 영역 안에서 한 번만 마운트한다. 로그인 후 서버 공지를 한 번씩 띄운다:
 * 필수 공지가 있으면 먼저 가운데 다이얼로그(`/notice-required`, [확인]으로만 닫힘), 그다음 오늘 숨기지 않은 일반 공지가 있으면
 * 바텀 시트(`/notice-popup`). 띄운 기록은 로그인 세션 동안 메모리에 남아(`shown-store.ts`) Activity 재생성에도 다시 뜨지 않고,
 * 로그아웃하면 지워져 다음 로그인 후 다시 뜬다. "오늘 하루 보지 않기"는 저장된다(`hidden-today.ts`).
 */
export function useNoticePopupLauncher(): void {
  const { data } = usePopupNoticesData();
  // 로그인 직후 생체 인증 등록 제안·재등록 프롬프트가 먼저다: 시트·프롬프트가 겹치지 않게 끝날 때까지 기다린다.
  const biometricPending = useBiometricFollowUpPending();
  // 계정 구분값(아이디 해시)이 정해지기 전에 읽으면 이미 확인한 필수 공지를 다시 띄운다.
  const accountKeyPending = useAccountKeyPending();
  const pathname = usePathname();
  const path = useRef(pathname);

  useEffect(() => {
    path.current = pathname;
    // 시트는 뜨면 본 것으로 친다(끌어 내려 닫을 수 있다). 필수 공지는 [확인]을 눌러야 본 것이다(`use-required-notice`).
    if (pathname === SHEET_PATH) markNoticeShown(SHEET_PATH);
  }, [pathname]);

  useEffect(() => {
    if (!data || biometricPending || accountKeyPending) return;
    const hasRequired = requiredNoticesOf(data, getAcknowledgedIds(getAccountKey())).length > 0;
    const hasSheet = sheetNoticesOf(data, getHiddenTodayIds()).length > 0;
    let step: Step = hasRequired ? 'required' : hasSheet ? 'sheet' : 'done';
    let attempts = 0;
    const timer = setInterval(() => {
      if (step === 'required') {
        // 다이얼로그가 떠 있는 동안 기다린다. [확인]으로 닫히면(또는 끝내 뜨지 못하면) 일반 공지로 넘어간다.
        if (path.current === REQUIRED_PATH) return;
        // 확인하지 않은 채 사라졌으면(Android Activity 재생성으로 스택이 초기화됨) 다시 띄운다.
        if (!wasNoticeShown(REQUIRED_PATH) && attempts < MAX_ATTEMPTS) {
          attempts += 1;
          navigateOnce(() => router.push(REQUIRED_PATH));
          return;
        }
        step = hasSheet ? 'sheet' : 'done';
        attempts = 0;
      }
      if (step === 'sheet' && !wasNoticeShown(SHEET_PATH) && attempts < MAX_ATTEMPTS) {
        attempts += 1;
        void openSheet(SHEET_PATH);
        return;
      }
      clearInterval(timer);
    }, RETRY_MS);
    return () => clearInterval(timer);
  }, [data, biometricPending, accountKeyPending]);
}
